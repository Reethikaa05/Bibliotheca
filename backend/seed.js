// Intercept require('mongoose') with our mock
const path = require('path')
const mockMongoose = require(path.join(__dirname, 'config', 'mock-mongoose'))
const Module = require('module')
const originalRequire = Module.prototype.require
Module.prototype.require = function (id) {
  if (id === 'mongoose') {
    return mockMongoose
  }
  return originalRequire.apply(this, arguments)
}

require('dotenv').config()
const mongoose  = require('mongoose')
const Book      = require('./models/Book')
const Member    = require('./models/Member')
const Borrow    = require('./models/Borrow')
const connectDB = require('./config/db')

const BOOKS = [
  { title: 'The Great Gatsby',           author: 'F. Scott Fitzgerald', genre: 'Fiction',     publishedYear: 1925, pages: 180,  isbn: '9780743273565', description: 'A novel set in the Roaring Twenties about the mysterious millionaire Jay Gatsby.', coverColor: '#1e3a5f', coverEmoji: '🥂', rating: 4.2, ratingsCount: 4821, copies: 5, language: 'English', publisher: 'Scribner', tags: ['classic','american','roaring twenties'], borrowedCount: 127, featured: true },
  { title: 'To Kill a Mockingbird',       author: 'Harper Lee',          genre: 'Fiction',     publishedYear: 1960, pages: 281,  isbn: '9780061935466', description: 'A story of racial injustice and loss of innocence in the American South.', coverColor: '#2d4a1e', coverEmoji: '🐦', rating: 4.5, ratingsCount: 6203, copies: 4, language: 'English', publisher: 'HarperCollins', tags: ['classic','justice','americana'], borrowedCount: 198, featured: true },
  { title: '1984',                        author: 'George Orwell',       genre: 'Fiction',     publishedYear: 1949, pages: 328,  isbn: '9780451524935', description: 'A dystopian social science fiction novel about totalitarianism.', coverColor: '#1a1a2e', coverEmoji: '👁', rating: 4.7, ratingsCount: 8912, copies: 6, language: 'English', publisher: 'Signet Classic', tags: ['dystopia','classic','political'], borrowedCount: 312, featured: true },
  { title: 'Sapiens',                     author: 'Yuval Noah Harari',   genre: 'History',     publishedYear: 2011, pages: 443,  isbn: '9780062316097', description: 'A brief history of humankind from the Stone Age to the present.', coverColor: '#3d2b1f', coverEmoji: '🦴', rating: 4.4, ratingsCount: 7241, copies: 4, language: 'English', publisher: 'Harper', tags: ['history','humanity','evolution'], borrowedCount: 203 },
  { title: 'Dune',                        author: 'Frank Herbert',       genre: 'Fiction',     publishedYear: 1965, pages: 688,  isbn: '9780441013593', description: 'An epic science fiction novel set in a distant future amidst a feudal interstellar society.', coverColor: '#5c3d11', coverEmoji: '🏜️', rating: 4.6, ratingsCount: 5832, copies: 3, language: 'English', publisher: 'Ace Books', tags: ['sci-fi','epic','desert'], borrowedCount: 156 },
  { title: 'The Pragmatic Programmer',    author: 'Andrew Hunt',         genre: 'Technology',  publishedYear: 1999, pages: 352,  isbn: '9780135957059', description: 'Tips and tricks for programmers to increase their productivity.', coverColor: '#1c3a4a', coverEmoji: '⚙️', rating: 4.5, ratingsCount: 3201, copies: 5, language: 'English', publisher: 'Addison-Wesley', tags: ['programming','software','career'], borrowedCount: 89 },
  { title: 'Clean Code',                  author: 'Robert C. Martin',    genre: 'Technology',  publishedYear: 2008, pages: 464,  isbn: '9780132350884', description: 'A handbook of agile software craftsmanship.', coverColor: '#1a2a1a', coverEmoji: '🧹', rating: 4.3, ratingsCount: 4102, copies: 4, language: 'English', publisher: 'Prentice Hall', tags: ['programming','best practices','refactoring'], borrowedCount: 142 },
  { title: 'Thinking, Fast and Slow',     author: 'Daniel Kahneman',     genre: 'Non-Fiction', publishedYear: 2011, pages: 499,  isbn: '9780374533557', description: 'Explores the two systems of thought: fast, intuitive thinking and slow, rational thinking.', coverColor: '#2a1a3a', coverEmoji: '🧠', rating: 4.3, ratingsCount: 5601, copies: 3, language: 'English', publisher: 'Farrar, Straus and Giroux', tags: ['psychology','behavior','decision-making'], borrowedCount: 178 },
  { title: 'The Hitchhiker\'s Guide',     author: 'Douglas Adams',       genre: 'Fiction',     publishedYear: 1979, pages: 193,  isbn: '9780345391803', description: 'A comedic science fiction series following Arthur Dent through the universe.', coverColor: '#1a3a2a', coverEmoji: '🚀', rating: 4.7, ratingsCount: 7832, copies: 5, language: 'English', publisher: 'Del Rey', tags: ['sci-fi','comedy','cult-classic'], borrowedCount: 245 },
  { title: 'Atomic Habits',               author: 'James Clear',         genre: 'Self-Help',   publishedYear: 2018, pages: 320,  isbn: '9780735211292', description: 'An easy and proven way to build good habits and break bad ones.', coverColor: '#3a2a1a', coverEmoji: '⚛️', rating: 4.6, ratingsCount: 9201, copies: 7, language: 'English', publisher: 'Avery', tags: ['habits','self-improvement','productivity'], borrowedCount: 321, featured: true },
  { title: 'The Alchemist',               author: 'Paulo Coelho',        genre: 'Fiction',     publishedYear: 1988, pages: 208,  isbn: '9780062315007', description: 'A magical story about following your dreams.', coverColor: '#3a1a1a', coverEmoji: '✨', rating: 4.0, ratingsCount: 8102, copies: 4, language: 'English', publisher: 'HarperOne', tags: ['spiritual','journey','philosophy'], borrowedCount: 267 },
  { title: 'Educated',                    author: 'Tara Westover',       genre: 'Biography',   publishedYear: 2018, pages: 334,  isbn: '9780399590504', description: 'A memoir about a young woman who leaves her survivalist family to go to college.', coverColor: '#2a3a1a', coverEmoji: '🎓', rating: 4.5, ratingsCount: 6203, copies: 3, language: 'English', publisher: 'Random House', tags: ['memoir','education','family'], borrowedCount: 189 },
  { title: 'The Name of the Wind',        author: 'Patrick Rothfuss',    genre: 'Fantasy',     publishedYear: 2007, pages: 662,  isbn: '9780756404741', description: 'The tale of a legendary figure told in his own voice.', coverColor: '#1a2a3a', coverEmoji: '🌬️', rating: 4.5, ratingsCount: 4801, copies: 4, language: 'English', publisher: 'DAW Books', tags: ['fantasy','magic','epic'], borrowedCount: 134 },
  { title: 'Meditations',                 author: 'Marcus Aurelius',     genre: 'Philosophy',  publishedYear: 180,  pages: 254,  isbn: '9780140449334', description: 'Personal writings of the Roman Emperor Marcus Aurelius on Stoic philosophy.', coverColor: '#2a2a1a', coverEmoji: '🏛️', rating: 4.6, ratingsCount: 5103, copies: 4, language: 'English', publisher: 'Penguin Classics', tags: ['stoicism','philosophy','ancient'], borrowedCount: 156 },
  { title: 'The Design of Everyday Things',author: 'Don Norman',         genre: 'Art',         publishedYear: 1988, pages: 368,  isbn: '9780465050659', description: 'A powerful primer on how and why some products satisfy customers while others frustrate them.', coverColor: '#1a3a3a', coverEmoji: '🎨', rating: 4.2, ratingsCount: 2801, copies: 3, language: 'English', publisher: 'Basic Books', tags: ['design','ux','psychology'], borrowedCount: 78 },
  { title: 'Dune Messiah',                author: 'Frank Herbert',       genre: 'Fiction',     publishedYear: 1969, pages: 226,  isbn: '9780441172696', description: 'The second book in the Dune Chronicles.', coverColor: '#4a2a11', coverEmoji: '🌙', rating: 4.1, ratingsCount: 2903, copies: 2, language: 'English', publisher: 'Ace Books', tags: ['sci-fi','epic','sequel'], borrowedCount: 67 },
  { title: 'Brief History of Time',       author: 'Stephen Hawking',     genre: 'Science',     publishedYear: 1988, pages: 212,  isbn: '9780553380163', description: 'A landmark volume in science writing about our understanding of the universe.', coverColor: '#0a1a2a', coverEmoji: '🌌', rating: 4.3, ratingsCount: 6401, copies: 5, language: 'English', publisher: 'Bantam Books', tags: ['physics','cosmology','science'], borrowedCount: 192 },
  { title: 'The Lean Startup',            author: 'Eric Ries',           genre: 'Non-Fiction', publishedYear: 2011, pages: 336,  isbn: '9780307887894', description: 'How constant innovation creates radically successful businesses.', coverColor: '#1a2a3a', coverEmoji: '🚀', rating: 4.1, ratingsCount: 3802, copies: 4, language: 'English', publisher: 'Crown Business', tags: ['startup','business','innovation'], borrowedCount: 143 },
  { title: 'Harry Potter & Sorcerer\'s Stone',author: 'J.K. Rowling',   genre: 'Fantasy',     publishedYear: 1997, pages: 309,  isbn: '9780590353427', description: 'The first novel in the Harry Potter series about a young wizard.', coverColor: '#1a0a2a', coverEmoji: '⚡', rating: 4.8, ratingsCount: 12031, copies: 8, language: 'English', publisher: 'Scholastic', tags: ['magic','children','fantasy'], borrowedCount: 487, featured: true },
  { title: 'The Subtle Art of Not Giving', author: 'Mark Manson',        genre: 'Self-Help',   publishedYear: 2016, pages: 224,  isbn: '9780062457714', description: 'A counterintuitive approach to living a good life.', coverColor: '#3a1a0a', coverEmoji: '🖕', rating: 4.0, ratingsCount: 7201, copies: 5, language: 'English', publisher: 'HarperOne', tags: ['self-help','mindset','lifestyle'], borrowedCount: 234 },
  { title: 'Ender\'s Game',               author: 'Orson Scott Card',    genre: 'Fiction',     publishedYear: 1985, pages: 352,  isbn: '9780812550702', description: 'A young boy is trained to be a military commander in a war against aliens.', coverColor: '#0a2a1a', coverEmoji: '🎮', rating: 4.4, ratingsCount: 5601, copies: 3, language: 'English', publisher: 'Tor Books', tags: ['sci-fi','military','youth'], borrowedCount: 167 },
  { title: 'Becoming',                    author: 'Michelle Obama',      genre: 'Biography',   publishedYear: 2018, pages: 448,  isbn: '9781524763138', description: 'An intimate memoir by the former First Lady of the United States.', coverColor: '#1a1a3a', coverEmoji: '👑', rating: 4.6, ratingsCount: 8903, copies: 5, language: 'English', publisher: 'Crown', tags: ['memoir','politics','inspiring'], borrowedCount: 312 },
  { title: 'The Selfish Gene',            author: 'Richard Dawkins',     genre: 'Science',     publishedYear: 1976, pages: 360,  isbn: '9780198788607', description: 'A gene-centred view of evolution.', coverColor: '#2a3a0a', coverEmoji: '🧬', rating: 4.3, ratingsCount: 3401, copies: 2, language: 'English', publisher: 'Oxford University Press', tags: ['biology','evolution','genetics'], borrowedCount: 89 },
  { title: 'Lord of the Rings: Fellowship', author: 'J.R.R. Tolkien',   genre: 'Fantasy',     publishedYear: 1954, pages: 479,  isbn: '9780618574940', description: 'The first volume of the epic fantasy trilogy.', coverColor: '#1a2a0a', coverEmoji: '💍', rating: 4.7, ratingsCount: 9812, copies: 6, language: 'English', publisher: 'Houghton Mifflin', tags: ['fantasy','epic','classic'], borrowedCount: 356 },
  { title: 'Shoe Dog',                    author: 'Phil Knight',         genre: 'Biography',   publishedYear: 2016, pages: 400,  isbn: '9781501135910', description: 'A memoir by the creator of Nike.', coverColor: '#2a1a0a', coverEmoji: '👟', rating: 4.5, ratingsCount: 4203, copies: 3, language: 'English', publisher: 'Scribner', tags: ['business','memoir','entrepreneurship'], borrowedCount: 167 },
]

const MEMBERS = [
  { name: 'Alice Johnson',   email: 'alice@lib.com',   phone: '555-0101', membershipType: 'premium', status: 'active'  },
  { name: 'Bob Williams',    email: 'bob@lib.com',     phone: '555-0102', membershipType: 'basic',   status: 'active'  },
  { name: 'Carol Davis',     email: 'carol@lib.com',   phone: '555-0103', membershipType: 'student', status: 'active'  },
  { name: 'David Martinez',  email: 'david@lib.com',   phone: '555-0104', membershipType: 'senior',  status: 'active'  },
  { name: 'Emma Wilson',     email: 'emma@lib.com',    phone: '555-0105', membershipType: 'premium', status: 'active'  },
  { name: 'Frank Brown',     email: 'frank@lib.com',   phone: '555-0106', membershipType: 'basic',   status: 'active'  },
  { name: 'Grace Lee',       email: 'grace@lib.com',   phone: '555-0107', membershipType: 'student', status: 'active'  },
  { name: 'Henry Taylor',    email: 'henry@lib.com',   phone: '555-0108', membershipType: 'basic',   status: 'suspended'},
  { name: 'Iris Anderson',   email: 'iris@lib.com',    phone: '555-0109', membershipType: 'premium', status: 'active'  },
  { name: 'James Thomas',    email: 'james@lib.com',   phone: '555-0110', membershipType: 'senior',  status: 'active'  },
]

async function seed() {
  await connectDB()
  console.log('\n🌱 Seeding Library Catalog...\n')

  await Promise.all([Book.deleteMany(), Member.deleteMany(), Borrow.deleteMany()])
  console.log('🗑  Cleared existing data')

  const books   = await Book.insertMany(BOOKS)
  console.log(`📚 Inserted ${books.length} books`)

  const members = await Member.insertMany(MEMBERS)
  console.log(`👥 Inserted ${members.length} members`)

  // Create some borrow records
  const borrows = []
  const now = new Date()

  // Active borrows
  borrows.push({ book: books[0]._id, member: members[0]._id, borrowedAt: new Date(now - 5*86400000), dueDate: new Date(now + 9*86400000),  status: 'active'   })
  borrows.push({ book: books[2]._id, member: members[1]._id, borrowedAt: new Date(now - 3*86400000), dueDate: new Date(now + 11*86400000), status: 'active'   })
  borrows.push({ book: books[6]._id, member: members[2]._id, borrowedAt: new Date(now - 8*86400000), dueDate: new Date(now + 6*86400000),  status: 'active'   })
  borrows.push({ book: books[9]._id, member: members[3]._id, borrowedAt: new Date(now - 12*86400000),dueDate: new Date(now + 2*86400000),  status: 'active'   })

  // Overdue
  borrows.push({ book: books[4]._id, member: members[4]._id, borrowedAt: new Date(now - 20*86400000),dueDate: new Date(now - 6*86400000),  status: 'overdue',  fine: 3.00 })
  borrows.push({ book: books[7]._id, member: members[5]._id, borrowedAt: new Date(now - 18*86400000),dueDate: new Date(now - 4*86400000),  status: 'overdue',  fine: 2.00 })

  // Returned
  borrows.push({ book: books[1]._id, member: members[6]._id, borrowedAt: new Date(now - 30*86400000),dueDate: new Date(now - 16*86400000), status: 'returned', returnedAt: new Date(now - 18*86400000) })
  borrows.push({ book: books[3]._id, member: members[7]._id, borrowedAt: new Date(now - 25*86400000),dueDate: new Date(now - 11*86400000), status: 'returned', returnedAt: new Date(now - 12*86400000) })

  await Borrow.insertMany(borrows)
  console.log(`📋 Inserted ${borrows.length} borrow records`)

  console.log('\n✅ Seed complete!')
  console.log(`   📚 Books:   ${books.length}`)
  console.log(`   👥 Members: ${members.length}`)
  console.log(`   📋 Borrows: ${borrows.length}`)
  console.log('\n🚀 Start server: npm run dev\n')
  process.exit(0)
}

seed().catch(err => { console.error(err); process.exit(1) })
