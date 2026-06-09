const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'mock-db.json');

// Generate 24-char hex string like MongoDB ObjectId
function generateObjectId() {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

// In-Memory Database state
let db = {
  books: [],
  members: [],
  borrows: []
};

// Load database from file if exists
function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const content = fs.readFileSync(DB_PATH, 'utf8');
      db = JSON.parse(content);
      // Ensure all arrays exist
      db.books = db.books || [];
      db.members = db.members || [];
      db.borrows = db.borrows || [];
    }
  } catch (err) {
    console.error('Error loading mock database:', err.message);
  }
}

// Save database to file
function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving mock database:', err.message);
  }
}

// Initial load
loadDb();

// Helper to get collection by model name
function getCollection(modelName) {
  const name = modelName.toLowerCase();
  if (name === 'book') return db.books;
  if (name === 'member') return db.members;
  if (name === 'borrow') return db.borrows;
  throw new Error(`Unknown model: ${modelName}`);
}

class Schema {
  constructor(definition, options) {
    this.definition = definition;
    this.options = options || {};
    this.preHooks = {};
    this.virtuals = {};
  }

  index(fields, options) {
    // Indexes are not needed in mock
    return this;
  }

  pre(hookName, fn) {
    if (!this.preHooks[hookName]) this.preHooks[hookName] = [];
    this.preHooks[hookName].push(fn);
    return this;
  }

  virtual(name) {
    const virtualObj = {
      get: (fn) => {
        this.virtuals[name] = { get: fn };
        return virtualObj;
      }
    };
    return virtualObj;
  }
}

Schema.Types = { ObjectId: 'ObjectId' };

class ObjectId {
  constructor(id) {
    this.id = id || generateObjectId();
  }
  toString() {
    return this.id;
  }
}

// Simple query matcher helper
function matchQuery(doc, filter) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, filterVal] of Object.entries(filter)) {
    if (key === '$or') {
      if (!Array.isArray(filterVal)) continue;
      const matched = filterVal.some(subFilter => matchQuery(doc, subFilter));
      if (!matched) return false;
      continue;
    }

    if (key === '$text') {
      const searchStr = filterVal.$search ? filterVal.$search.toLowerCase() : '';
      if (!searchStr) continue;
      // Search in title, author, description, tags
      const title = (doc.title || '').toLowerCase();
      const author = (doc.author || '').toLowerCase();
      const description = (doc.description || '').toLowerCase();
      const tags = (doc.tags || []).map(t => t.toLowerCase());
      const words = searchStr.split(/\s+/);
      const match = words.some(word => 
        title.includes(word) || 
        author.includes(word) || 
        description.includes(word) || 
        tags.some(t => t.includes(word))
      );
      if (!match) return false;
      continue;
    }

    const docVal = doc[key];

    if (filterVal && typeof filterVal === 'object' && !Array.isArray(filterVal)) {
      // Handle operators: $gte, $lte, $regex
      for (const [op, opVal] of Object.entries(filterVal)) {
        if (op === '$gte') {
          if (!(docVal >= opVal)) return false;
        } else if (op === '$lte') {
          if (!(docVal <= opVal)) return false;
        } else if (op === '$regex') {
          const regex = new RegExp(opVal, filterVal.$options || '');
          if (!regex.test(String(docVal || ''))) return false;
        } else if (op === '$gt') {
          if (!(docVal > opVal)) return false;
        } else if (op === '$in') {
          if (!Array.isArray(opVal) || !opVal.includes(docVal)) return false;
        }
      }
    } else {
      // Exact match (compare strings for ObjectIds)
      const docValStr = docVal && docVal.toString ? docVal.toString() : docVal;
      const filterValStr = filterVal && filterVal.toString ? filterVal.toString() : filterVal;
      if (docValStr !== filterValStr) return false;
    }
  }
  return true;
}

// Helper to deep copy object
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// Mock Query Class to support chainable Mongoose queries (.sort, .skip, .limit, .populate, .lean)
class MockQuery {
  constructor(modelClass, docs, isFindOne = false) {
    this.modelClass = modelClass;
    this.docs = docs; // raw matched copies
    this.isFindOne = isFindOne;
    this._sortObj = null;
    this._skipNum = 0;
    this._limitNum = null;
    this._populatePaths = [];
    this._isLean = false;
  }

  sort(sortVal) {
    this._sortObj = sortVal;
    return this;
  }

  skip(num) {
    this._skipNum = Number(num) || 0;
    return this;
  }

  limit(num) {
    this._limitNum = Number(num);
    return this;
  }

  populate(path, select) {
    this._populatePaths.push({ path, select });
    return this;
  }

  lean() {
    this._isLean = true;
    return this;
  }

  // Execute query operations
  execute() {
    let results = clone(this.docs);

    // Apply sort
    if (this._sortObj) {
      let sortKey = '';
      let sortDir = 1;
      if (typeof this._sortObj === 'string') {
        if (this._sortObj.startsWith('-')) {
          sortKey = this._sortObj.slice(1);
          sortDir = -1;
        } else {
          sortKey = this._sortObj;
          sortDir = 1;
        }
      } else if (typeof this._sortObj === 'object') {
        const keys = Object.keys(this._sortObj);
        if (keys.length > 0) {
          sortKey = keys[0];
          sortDir = this._sortObj[keys[0]];
        }
      }

      if (sortKey) {
        results.sort((a, b) => {
          const valA = a[sortKey];
          const valB = b[sortKey];
          if (valA === valB) return 0;
          if (valA === undefined || valA === null) return 1;
          if (valB === undefined || valB === null) return -1;
          if (valA < valB) return -1 * sortDir;
          return 1 * sortDir;
        });
      }
    }

    // Apply skip & limit
    if (this._skipNum > 0) {
      results = results.slice(this._skipNum);
    }
    if (this._limitNum !== null && this._limitNum >= 0) {
      results = results.slice(0, this._limitNum);
    }

    // Apply populate
    if (this._populatePaths.length > 0) {
      for (const p of this._populatePaths) {
        for (const doc of results) {
          const refId = doc[p.path];
          if (refId) {
            // Determine reference collection based on model relations
            let refColl = [];
            if (p.path === 'book' || p.path === 'booksCheckedOut') {
              refColl = db.books;
            } else if (p.path === 'member') {
              refColl = db.members;
            }

            if (Array.isArray(refId)) {
              // Array reference
              doc[p.path] = refId.map(id => {
                const found = refColl.find(item => item._id === id.toString());
                return found ? filterPopulatedFields(found, p.select) : id;
              });
            } else {
              // Single reference
              const found = refColl.find(item => item._id === refId.toString());
              if (found) {
                doc[p.path] = filterPopulatedFields(found, p.select);
              }
            }
          }
        }
      }
    }

    function filterPopulatedFields(item, select) {
      if (!select) return clone(item);
      const fields = select.split(/\s+/).filter(Boolean);
      const res = { _id: item._id };
      for (const f of fields) {
        if (f.startsWith('-')) {
          // Negative select (exclude) - omit for simple mock if possible
        } else {
          res[f] = item[f];
        }
      }
      return res;
    }

    // Convert to mock document class instances (unless lean)
    if (this.isFindOne) {
      if (results.length === 0) return null;
      return this._isLean ? results[0] : new this.modelClass(results[0]);
    } else {
      return this._isLean 
        ? results 
        : results.map(r => new this.modelClass(r));
    }
  }

  // Support thenable for async/await
  then(onFulfilled, onRejected) {
    try {
      const res = this.execute();
      return Promise.resolve(res).then(onFulfilled, onRejected);
    } catch (err) {
      return Promise.reject(err).catch(onRejected);
    }
  }
}

// Create a Model Class Factory
function createModel(modelName, schema) {
  const collection = getCollection(modelName);

  class Document {
    constructor(data) {
      Object.assign(this, clone(data || {}));
      if (!this._id) {
        this._id = generateObjectId();
      }
      
      // Define virtual getters on instances
      if (schema && schema.virtuals) {
        for (const [vName, vConf] of Object.entries(schema.virtuals)) {
          Object.defineProperty(this, vName, {
            get: vConf.get.bind(this),
            enumerable: true,
            configurable: true
          });
        }
      }
    }

    async save() {
      // Run pre-save hooks
      if (schema && schema.preHooks['save']) {
        for (const hookFn of schema.preHooks['save']) {
          await new Promise((resolve) => hookFn.call(this, resolve));
        }
      }

      this.updatedAt = new Date();
      if (!this.createdAt) {
        this.createdAt = new Date();
      }

      // Find index in collection
      const rawData = clone(this);
      const idx = collection.findIndex(item => item._id === this._id);
      if (idx >= 0) {
        collection[idx] = rawData;
      } else {
        collection.push(rawData);
      }

      saveDb();
      return this;
    }
  }

  class Model {
    constructor(data) {
      return new Document(data);
    }

    static get modelName() {
      return modelName;
    }

    static get schema() {
      return schema;
    }

    static async deleteMany() {
      collection.length = 0;
      saveDb();
      return { deletedCount: collection.length };
    }

    static find(filter) {
      const matched = collection.filter(doc => matchQuery(doc, filter));
      return new MockQuery(Document, matched, false);
    }

    static findOne(filter) {
      const matched = collection.filter(doc => matchQuery(doc, filter));
      return new MockQuery(Document, matched, true);
    }

    static findById(id) {
      const found = collection.find(doc => doc._id === (id ? id.toString() : ''));
      return new MockQuery(Document, found ? [found] : [], true);
    }

    static async create(data) {
      const docs = Array.isArray(data) ? data : [data];
      const created = [];
      for (const d of docs) {
        const docInstance = new Document(d);
        await docInstance.save();
        created.push(docInstance);
      }
      return Array.isArray(data) ? created : created[0];
    }

    static async insertMany(data) {
      return this.create(data);
    }

    static countDocuments(filter) {
      const matched = collection.filter(doc => matchQuery(doc, filter));
      return Promise.resolve(matched.length);
    }

    static async findByIdAndUpdate(id, update, options) {
      const idx = collection.findIndex(doc => doc._id === (id ? id.toString() : ''));
      if (idx < 0) return null;

      const doc = collection[idx];
      
      // Handle MongoDB update operators: $inc, $push, $pull, $set
      if (update.$inc) {
        for (const [k, v] of Object.entries(update.$inc)) {
          doc[k] = (Number(doc[k]) || 0) + Number(v);
        }
      }
      if (update.$push) {
        for (const [k, v] of Object.entries(update.$push)) {
          if (!Array.isArray(doc[k])) doc[k] = [];
          doc[k].push(v);
        }
      }
      if (update.$pull) {
        for (const [k, v] of Object.entries(update.$pull)) {
          if (Array.isArray(doc[k])) {
            doc[k] = doc[k].filter(item => item.toString() !== v.toString());
          }
        }
      }
      if (update.$set) {
        Object.assign(doc, update.$set);
      }

      // Handle direct updates (if no operators used)
      const hasOperators = Object.keys(update).some(k => k.startsWith('$'));
      if (!hasOperators) {
        Object.assign(doc, update);
      }

      // Wrap in document instance to run pre-save hooks
      const docInstance = new Document(doc);
      await docInstance.save();

      return options && options.new === false ? doc : docInstance;
    }

    static async findByIdAndDelete(id) {
      const idx = collection.findIndex(doc => doc._id === (id ? id.toString() : ''));
      if (idx < 0) return null;
      const deleted = collection.splice(idx, 1)[0];
      saveDb();
      return new Document(deleted);
    }

    static async aggregate(pipeline) {
      // Simulate the aggregations used in stats endpoint
      // Pipeline 1: copies sum
      // Book.aggregate([{ $group: { _id: null, total: { $sum: '$copies' } } }])
      const isCopiesSum = pipeline.some(p => p.$group && p.$group.total && p.$group.total.$sum === '$copies');
      if (isCopiesSum) {
        const sum = collection.reduce((acc, doc) => acc + (Number(doc.copies) || 0), 0);
        return [{ _id: null, total: sum }];
      }

      // Pipeline 2: byGenre
      // Book.aggregate([{ $group: { _id: '$genre', count: { $sum: 1 } } }, { $sort: { count: -1 } }])
      const isGenreGroup = pipeline.some(p => p.$group && p.$group._id === '$genre');
      if (isGenreGroup) {
        const counts = {};
        for (const doc of collection) {
          const g = doc.genre || 'Other';
          counts[g] = (counts[g] || 0) + 1;
        }
        const results = Object.entries(counts).map(([k, v]) => ({ _id: k, count: v }));
        results.sort((a, b) => b.count - a.count);
        return results;
      }

      // Pipeline 3: byStatus
      // Book.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
      const isStatusGroup = pipeline.some(p => p.$group && p.$group._id === '$status');
      if (isStatusGroup) {
        const counts = {};
        for (const doc of collection) {
          const s = doc.status || 'available';
          counts[s] = (counts[s] || 0) + 1;
        }
        return Object.entries(counts).map(([k, v]) => ({ _id: k, count: v }));
      }

      return [];
    }
  }

  return Model;
}

const mockMongoose = {
  Schema,
  Types: { ObjectId },
  connection: {
    readyState: 1, // connected
    host: 'In-Memory Mock Database'
  },
  connect: async () => {
    console.log('✅ In-Memory Mock Database connected successfully.');
    return { connection: mockMongoose.connection };
  },
  disconnect: async () => {
    return true;
  },
  model: (name, schema) => {
    // Return cached model or create a new one
    if (mockMongoose.models[name]) return mockMongoose.models[name];
    const model = createModel(name, schema);
    mockMongoose.models[name] = model;
    return model;
  },
  models: {}
};

module.exports = mockMongoose;
