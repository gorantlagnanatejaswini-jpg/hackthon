import { useEffect, useState } from 'react'

import './App.css'



const DEFAULT_BOOKS = [

  { id: 1, title: 'Java Programming', author: 'Herbert Schildt', category: 'Programming', block: 'A', floor: '1', shelf: 'A-01', totalCopies: 3, availableCopies: 3, available: true, borrowedBy: null, borrowedRecords: [], hasPdf: true },

  { id: 2, title: 'Python Basics', author: 'Mark Lutz', category: 'Programming', block: 'A', floor: '1', shelf: 'A-02', totalCopies: 3, availableCopies: 3, available: true, borrowedBy: null, borrowedRecords: [], hasPdf: true },

  { id: 3, title: 'Data Structures', author: 'Narasimha Karumanchi', category: 'Computer Science', block: 'B', floor: '1', shelf: 'B-01', totalCopies: 2, availableCopies: 2, available: true, borrowedBy: null, borrowedRecords: [], hasPdf: true },

  { id: 4, title: 'Artificial Intelligence', author: 'Stuart Russell', category: 'AI', block: 'B', floor: '2', shelf: 'B-03', totalCopies: 2, availableCopies: 2, available: true, borrowedBy: null, borrowedRecords: [], hasPdf: true },

  { id: 5, title: 'Web Development', author: 'Jon Duckett', category: 'Web Technology', block: 'A', floor: '2', shelf: 'A-05', totalCopies: 3, availableCopies: 3, available: true, borrowedBy: null, borrowedRecords: [], hasPdf: true }

]



function getDateAfterDays(days) {

  const date = new Date()

  date.setDate(date.getDate() + days)

  const year = date.getFullYear()

  const month = String(date.getMonth() + 1).padStart(2, '0')

  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`

}



function formatDate(dateValue) {

  if (!dateValue) return 'Not set'

  return new Date(dateValue + 'T00:00:00').toLocaleDateString()

}



function upgradeBooks(savedBooks) {

  if (!Array.isArray(savedBooks)) return DEFAULT_BOOKS



  return savedBooks.map(book => {

    const oldBorrowedRecords = (Array.isArray(book.borrowedRecords)

      ? book.borrowedRecords

      : book.borrowedBy

        ? [{ username: book.borrowedBy, borrowedDate: getDateAfterDays(-1), dueDate: getDateAfterDays(13) }]

        : []).map((record, index) => ({

          ...record,

          id: record.id || `${book.id}-${index}-${Date.now()}`

        }))



    const defaultBook = DEFAULT_BOOKS.find(item => item.id === book.id)

    const totalCopies = Math.max(1, Number(book.totalCopies) || defaultBook?.totalCopies || 1)

    const availableCopies = book.availableCopies !== undefined

      ? Math.max(0, Math.min(totalCopies, Number(book.availableCopies) || 0))

      : Math.max(0, totalCopies - oldBorrowedRecords.length)



    return {

      ...book,

      block: book.block || DEFAULT_BOOKS.find(item => item.id === book.id)?.block || 'A',

      floor: book.floor || DEFAULT_BOOKS.find(item => item.id === book.id)?.floor || '1',

      shelf: book.shelf || DEFAULT_BOOKS.find(item => item.id === book.id)?.shelf || 'A-01',

      totalCopies,

      availableCopies,

      borrowedRecords: oldBorrowedRecords,

      available: availableCopies > 0,

      borrowedBy: oldBorrowedRecords[0]?.username || null

    }

  })

}



function loadData(key, fallback) {

  try {

    const savedData = localStorage.getItem(key)



    if (savedData === null) {

      return fallback

    }



    const parsedData = JSON.parse(savedData)



    if (key === 'libraryBooks') {

      return !Array.isArray(parsedData) || parsedData.length === 0

        ? DEFAULT_BOOKS

        : upgradeBooks(parsedData)

    }



    return Array.isArray(fallback) && !Array.isArray(parsedData)

      ? fallback

      : parsedData

  } catch {

    return fallback

  }

}



const DB_NAME = 'LibraryPDFDatabase'

const STORE_NAME = 'bookPDFs'



function openPdfDatabase() {

  return new Promise((resolve, reject) => {

    const request = indexedDB.open(DB_NAME, 1)



    request.onupgradeneeded = () => {

      const db = request.result

      if (!db.objectStoreNames.contains(STORE_NAME)) {

        db.createObjectStore(STORE_NAME, { keyPath: 'bookId' })

      }

    }



    request.onsuccess = () => resolve(request.result)

    request.onerror = () => reject(request.error)

  })

}



async function saveBookPDF(bookId, file) {

  const db = await openPdfDatabase()



  return new Promise((resolve, reject) => {

    const transaction = db.transaction(STORE_NAME, 'readwrite')



    transaction.objectStore(STORE_NAME).put({

      bookId: Number(bookId),

      fileName: file.name || 'Sample Book.pdf',

      fileType: 'application/pdf',

      blob: file

    })



    transaction.oncomplete = () => {

      db.close()

      resolve()

    }



    transaction.onerror = () => {

      db.close()

      reject(transaction.error)

    }

  })

}



async function getBookPDF(bookId) {

  const db = await openPdfDatabase()



  return new Promise((resolve, reject) => {

    const transaction = db.transaction(STORE_NAME, 'readonly')

    const request = transaction.objectStore(STORE_NAME).get(Number(bookId))



    request.onsuccess = () => resolve(request.result || null)

    request.onerror = () => reject(request.error)

    transaction.oncomplete = () => db.close()

  })

}



async function deleteBookPDF(bookId) {

  const db = await openPdfDatabase()



  return new Promise((resolve, reject) => {

    const transaction = db.transaction(STORE_NAME, 'readwrite')

    transaction.objectStore(STORE_NAME).delete(Number(bookId))



    transaction.oncomplete = () => {

      db.close()

      resolve()

    }



    transaction.onerror = () => {

      db.close()

      reject(transaction.error)

    }

  })

}



function createSamplePdf(book) {

  const escapeText = value =>

    String(value).replace(/[^\x20-\x7E]/g, '').replace(/[**\\\\**()]/g, '\\\\$&')



  const lines = [

    book.title,

    'Online Library Management System',

    'Sample Book Preview',

    'Book Title: ' + book.title,

    'Author: ' + book.author,

    'Category: ' + book.category,

    'Introduction',

    'This is a sample educational preview.',

    'It is created for the Online Library project.',

    'This is not the complete published textbook.'

  ]



  let stream = 'BT\n/F1 16 Tf\n50 780 Td\n'



  lines.forEach((line, index) => {

    if (index > 0) stream += '0 -35 Td\n'

    stream += '(' + escapeText(line) + ') Tj\n'

  })



  stream += 'ET'



  const objects = [

    '<< /Type /Catalog /Pages 2 0 R >>',

    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',

    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',

    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',

    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'

  ]



  let pdf = '%PDF-1.4\n'

  const offsets = [0]



  objects.forEach((object, index) => {

    offsets.push(pdf.length)

    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n'

  })



  const xrefPosition = pdf.length

  pdf += 'xref\n0 6\n0000000000 65535 f \n'



  for (let i = 1; i < offsets.length; i++) {

    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n'

  }



  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'

  pdf += xrefPosition + '\n%%EOF'



  return new Blob([pdf], { type: 'application/pdf' })

}



function App() {

  const [section, setSection] = useState('home')



  const [books, setBooks] = useState(() =>

    loadData('libraryBooks', DEFAULT_BOOKS)

  )



  const [users, setUsers] = useState(() =>

    loadData('libraryUsers', [

      {

        name: 'Demo User',

        username: 'user',

        email: 'user@gmail.com',

        password: '1234'

      }

    ])

  )



  const [transactions, setTransactions] = useState(() =>

    loadData('transactionHistory', [])

  )



  const [reservations, setReservations] = useState(() =>

    loadData('bookReservations', [])

  )



  const [currentUser, setCurrentUser] = useState(null)

  const [search, setSearch] = useState('')

  const [loginType, setLoginType] = useState('user')

  const [loginData, setLoginData] = useState({ username: '', password: '' })

  const [loginMessage, setLoginMessage] = useState('')



  const [registerData, setRegisterData] = useState({

    name: '', username: '', email: '', password: '', confirmPassword: ''

  })



  const [registerMessage, setRegisterMessage] = useState('')



  const [newBook, setNewBook] = useState({

    title: '', author: '', category: '', block: '', floor: '', shelf: '', totalCopies: '1'

  })



  const [pdfFile, setPdfFile] = useState(null)

  const [preview, setPreview] = useState(null)

  const [notice, setNotice] = useState('')



  useEffect(() => {

    localStorage.setItem('libraryBooks', JSON.stringify(books))

  }, [books])



  useEffect(() => {

    localStorage.setItem('libraryUsers', JSON.stringify(users))

  }, [users])



  useEffect(() => {

    localStorage.setItem('transactionHistory', JSON.stringify(transactions))

  }, [transactions])



  useEffect(() => {

    localStorage.setItem('bookReservations', JSON.stringify(reservations))

  }, [reservations])



  useEffect(() => {

    async function createDefaultPDFs() {

      try {

        for (const book of DEFAULT_BOOKS) {

          const saved = await getBookPDF(book.id)



          if (!saved) {

            await saveBookPDF(book.id, createSamplePdf(book))

          }

        }

      } catch (error) {

        console.error('Sample PDF creation failed:', error)

      }

    }



    createDefaultPDFs()

  }, [])



  useEffect(() => {

    return () => {

      if (preview) URL.revokeObjectURL(preview.url)

    }

  }, [preview])



  function navigate(page) {

    setSection(page)

    setNotice('')

  }



  function handleRegister(event) {

    event.preventDefault()



    const { name, username, email, password, confirmPassword } = registerData



    if (!name || !username || !email || !password || !confirmPassword) {

      setRegisterMessage('Please fill all fields.')

      return

    }



    if (users.some(user => user.username.toLowerCase() === username.toLowerCase())) {

      setRegisterMessage('Username already exists.')

      return

    }



    if (password !== confirmPassword) {

      setRegisterMessage('Passwords do not match.')

      return

    }



    setUsers([...users, { name, username, email, password }])

    setRegisterData({ name: '', username: '', email: '', password: '', confirmPassword: '' })

    setRegisterMessage('')

    setNotice('Registration successful! Please login.')

    navigate('login')

  }

    function handleLogin(event) {

    event.preventDefault()



    const { username, password } = loginData



    if (loginType === 'admin') {

      if (username === 'admin' && password === 'admin123') {

        setLoginMessage('')

        setLoginData({ username: '', password: '' })

        navigate('adminDashboard')

      } else {

        setLoginMessage('Invalid admin username or password.')

      }

      return

    }



    const user = users.find(item =>

      item.username === username && item.password === password

    )



    if (!user) {

      setLoginMessage('Invalid username or password.')

      return

    }



    setCurrentUser(user)

    setLoginMessage('')

    setLoginData({ username: '', password: '' })

    navigate('userDashboard')

  }



  function borrowBook(bookId) {

    if (!currentUser) {

      setNotice('Please login as a user first.')

      navigate('login')

      return

    }



    const book = books.find(item => item.id === bookId)



    if (!book || book.availableCopies < 1) {

      setNotice('No copies are currently available. You can join the reservation queue.')

      return

    }



    if (book.borrowedRecords.some(record => record.username === currentUser.username)) {

      setNotice('You have already borrowed a copy of this book.')

      return

    }



    const borrowedDate = getDateAfterDays(0)

    const dueDate = getDateAfterDays(14)



    setBooks(oldBooks => oldBooks.map(item => {

      if (item.id !== bookId) return item



      const borrowedRecords = [...item.borrowedRecords, {

        id: Date.now(),

        username: currentUser.username,

        borrowedDate,

        dueDate

      }]



      const availableCopies = Math.max(0, item.availableCopies - 1)



      return {

        ...item,

        borrowedRecords,

        availableCopies,

        available: availableCopies > 0,

        borrowedBy: borrowedRecords[0]?.username || null

      }

    }))



    setTransactions(old => [...old, {

      username: currentUser.username,

      bookTitle: book.title,

      author: book.author,

      action: 'Borrowed',

      date: new Date().toLocaleString(),

      dueDate

    }])



    setNotice(book.title + ' borrowed successfully! Please return it by ' + formatDate(dueDate) + '.')

  }



  function reserveBook(bookId) {

    if (!currentUser) {

      setNotice('Please login as a user first to reserve a book.')

      navigate('login')

      return

    }



    const book = books.find(item => item.id === bookId)



    if (!book) return



    if (book.availableCopies > 0) {

      setNotice('A copy is available. You can borrow this book directly.')

      return

    }



    if (book.borrowedRecords.some(record => record.username === currentUser.username)) {

      setNotice('You already have this book borrowed.')

      return

    }



    if (reservations.some(item =>

      item.bookId === bookId && item.username === currentUser.username

    )) {

      setNotice('You are already in the reservation queue for this book.')

      return

    }



    const reservation = {

      id: Date.now() + Math.floor(Math.random() * 1000),

      bookId,

      username: currentUser.username,

      reservedAt: new Date().toISOString()

    }



    setReservations(old => [...old, reservation])



    const position = reservations.filter(item => item.bookId === bookId).length + 1



    setNotice('Reservation successful! Your queue position is ' + position + '.')

  }



  function cancelReservation(reservationId) {

    setReservations(old => old.filter(item => item.id !== reservationId))

    setNotice('Your reservation has been cancelled.')

  }



  function returnBook(bookId) {

    const book = books.find(item => item.id === bookId)



    if (!book || !currentUser) return



    const userLoan = book.borrowedRecords.find(

      record => record.username === currentUser.username

    )



    if (!userLoan) return



    const nextReservation = reservations.find(item => item.bookId === bookId)

    const returnedDate = getDateAfterDays(0)



    setBooks(oldBooks => oldBooks.map(item => {

      if (item.id !== bookId) return item



      const remainingLoans = item.borrowedRecords.filter(

        record => record.username !== currentUser.username

      )



      const updatedLoans = nextReservation

        ? [...remainingLoans, {

            id: Date.now(),

            username: nextReservation.username,

            borrowedDate: returnedDate,

            dueDate: getDateAfterDays(14)

          }]

        : remainingLoans



      const availableCopies = nextReservation

        ? item.availableCopies

        : Math.min(item.totalCopies, item.availableCopies + 1)



      return {

        ...item,

        borrowedRecords: updatedLoans,

        availableCopies,

        available: availableCopies > 0,

        borrowedBy: updatedLoans[0]?.username || null

      }

    }))



    setTransactions(old => [...old, {

      username: currentUser.username,

      bookTitle: book.title,

      author: book.author,

      action: 'Returned',

      date: new Date().toLocaleString()

    }])



    if (nextReservation) {

      setReservations(old => old.filter(item => item.id !== nextReservation.id))



      setTransactions(old => [...old, {

        username: nextReservation.username,

        bookTitle: book.title,

        author: book.author,

        action: 'Borrowed (Reservation fulfilled)',

        date: new Date().toLocaleString(),

        dueDate: getDateAfterDays(14)

      }])



      setNotice(book.title + ' returned. The next person in the reservation queue has been assigned the copy.')

    } else {

      setNotice(book.title + ' has been returned successfully!')

    }

  }



  async function addBook(event) {

    event.preventDefault()



    const { title, author, category, block, floor, shelf } = newBook

    const totalCopies = Number(newBook.totalCopies)



    if (

      !title.trim() ||

      !author.trim() ||

      !category.trim() ||

      !block.trim() ||

      !floor.trim() ||

      !shelf.trim() ||

      !Number.isInteger(totalCopies) ||

      totalCopies < 1

    ) {

      setNotice('Please fill in all book details.')

      return

    }



    if (pdfFile && pdfFile.type !== 'application/pdf') {

      setNotice('Please select a valid PDF file.')

      return

    }



    const id = books.length

      ? Math.max(...books.map(book => Number(book.id))) + 1

      : 1



    const book = {

      id,

      title: title.trim(),

      author: author.trim(),

      category: category.trim(),

      block: block.trim(),

      floor: floor.trim(),

      shelf: shelf.trim(),

      totalCopies,

      availableCopies: totalCopies,

      available: true,

      borrowedBy: null,

      borrowedRecords: [],

      hasPdf: Boolean(pdfFile)

    }



    try {

      if (pdfFile) await saveBookPDF(id, pdfFile)



      setBooks(old => [...old, book])

      setNewBook({ title: '', author: '', category: '', block: '', floor: '', shelf: '', totalCopies: '1' })

      setPdfFile(null)

      event.target.reset()

      setNotice('Book added successfully!')

    } catch (error) {

      console.error(error)

      setNotice('Could not save the PDF. Please try again.')

    }

  }



  async function deleteBook(bookId) {

    if (!window.confirm('Are you sure you want to delete this book?')) return



    setBooks(old => old.filter(book => book.id !== bookId))

    setReservations(old => old.filter(item => item.bookId !== bookId))



    try {

      await deleteBookPDF(bookId)

    } catch (error) {

      console.error(error)

    }



    setNotice('Book deleted successfully!')

  }



  async function previewBook(book) {

    try {

      const saved = await getBookPDF(book.id)



      if (!saved || !saved.blob) {

        setNotice('PDF is not available. Please ask the admin to upload it.')

        return

      }



      const url = URL.createObjectURL(saved.blob)

      setPreview({ title: book.title, url })

    } catch (error) {

      console.error(error)

      setNotice('Unable to open this PDF.')

    }

  }



  function closePreview() {

    setPreview(null)

  }



  function logout() {

    setCurrentUser(null)

    setLoginData({ username: '', password: '' })

    setLoginMessage('')

    navigate('home')

    setNotice('Logged out successfully!')

  }



  const filteredBooks = books.filter(book =>

    (book.title + ' ' + book.author + ' ' + book.category + ' ' + book.block + ' ' + book.floor + ' ' + book.shelf)

      .toLowerCase()

      .includes(search.toLowerCase())

  )



  const borrowedBooks = currentUser

    ? books.flatMap(book => book.borrowedRecords

        .filter(record => record.username === currentUser.username)

        .map(record => ({ ...book, loan: record })))

    : []



  const userReservations = currentUser

    ? reservations.filter(item => item.username === currentUser.username)

    : []



  const userTransactions = currentUser

    ? transactions.filter(item => item.username === currentUser.username).slice().reverse()

    : []

      return (

    <>

      <header>

        <h1>📚 Online Library Management System</h1>

        <nav>

          <button onClick={() => navigate('home')}>🏠 Home</button>

          <button onClick={() => navigate('books')}>📚 Books</button>

          <button onClick={() => navigate('login')}>🔐 Login</button>

        </nav>

      </header>



      {notice && <p className="notice">{notice}</p>}



      {section === 'home' && (

        <section className="section">

          <div className="hero">

            <h2>📖 Welcome to Online Library</h2>

            <p>Find, explore and borrow your favorite books easily.</p>

            <button onClick={() => navigate('books')}>📚 Explore Books</button>

          </div>



          <div className="features">

            <div className="feature">

              <h3>👤 User Module</h3>

              <p>Search books, view details and borrow books.</p>

            </div>

            <div className="feature">

              <h3>🔐 Admin Module</h3>

              <p>Manage books through the admin dashboard.</p>

            </div>

            <div className="feature">

              <h3>🔎 Easy Search</h3>

              <p>Search books by title or author.</p>

            </div>

          </div>

        </section>

      )}



      {section === 'books' && (

        <section className="section">

          <div className="page-box">

            <h2>📚 Available Books</h2>

            <input

              id="searchBox"

              type="text"

              placeholder="🔎 Search by title or author..."

              value={search}

              onChange={event => setSearch(event.target.value)}

            />



            <div className="book-container">

              {filteredBooks.length === 0 ? (

                <p>No books found.</p>

              ) : filteredBooks.map(book => (

                <div className="book" key={book.id}>

                  <h3>{book.title}</h3>

                  <p><b>Author:</b> {book.author}</p>

                  <p><b>Category:</b> {book.category}</p>

                  <p><b>Total copies:</b> {book.totalCopies}</p>

                  <p><b>Available copies:</b> {book.availableCopies}</p>

                  <p className="book-location"><b>📍 Location:</b> Block {book.block}, Floor {book.floor}, Shelf {book.shelf}</p>



                  <p className={book.availableCopies > 0 ? 'available' : 'unavailable'}>

                    {book.availableCopies > 0 ? 'Available' : 'Currently Unavailable'}

                  </p>



                  {book.availableCopies === 0 && (

                    <>

                      <p className="availability-info">

                        <b>Expected availability:</b>{' '}

                        {book.borrowedRecords.length

                          ? formatDate(book.borrowedRecords.map(record => record.dueDate).sort()[0])

                          : 'Not scheduled'}

                      </p>

                      <p>

                        <b>People waiting:</b>{' '}

                        {reservations.filter(item => item.bookId === book.id).length}

                      </p>

                    </>

                  )}



                  <div className="book-actions">

                    <button className="preview-button" onClick={() => previewBook(book)}>

                      📄 Preview Book

                    </button>



                    {book.availableCopies > 0 ? (

                      <button onClick={() => borrowBook(book.id)}>

                        📚 Borrow Book

                      </button>

                    ) : (

                      <button className="reserve-button" onClick={() => reserveBook(book.id)}>

                        🕒 Join Reservation Queue

                      </button>

                    )}

                  </div>

                </div>

              ))}

            </div>

          </div>

        </section>

      )}



      {section === 'login' && (

        <section className="section">

          <form className="login-box" onSubmit={handleLogin}>

            <h2>🔐 Login</h2>



            <select value={loginType} onChange={event => {

              setLoginType(event.target.value)

              setLoginMessage('')

            }}>

              <option value="user">👤 User Login</option>

              <option value="admin">🔐 Admin Login</option>

            </select>



            <input

              type="text"

              placeholder="👤 Enter username"

              value={loginData.username}

              onChange={event => setLoginData({ ...loginData, username: event.target.value })}

              required

            />



            <input

              type="password"

              placeholder="🔑 Enter password"

              value={loginData.password}

              onChange={event => setLoginData({ ...loginData, password: event.target.value })}

              required

            />



            <button type="submit">🔐 Login</button>

            <p id="loginMessage">{loginMessage}</p>



            {loginType === 'user' ? (

              <p id="registerLink">

                New user?{' '}

                <button type="button" className="link-button" onClick={() => navigate('register')}>

                  Register here

                </button>

              </p>

            ) : (

              <p id="adminDemo">

                <b>🔐 Demo Admin</b><br />

                Username: admin<br />

                Password: admin123

              </p>

            )}



            <p className="hint">Demo user: user / 1234</p>

          </form>

        </section>

      )}



      {section === 'register' && (

        <section className="section">

          <form className="login-box" onSubmit={handleRegister}>

            <h2>📝 User Registration</h2>



            <input

              placeholder="👤 Enter full name"

              value={registerData.name}

              onChange={event => setRegisterData({ ...registerData, name: event.target.value })}

              required

            />



            <input

              placeholder="🔑 Create username"

              value={registerData.username}

              onChange={event => setRegisterData({ ...registerData, username: event.target.value })}

              required

            />



            <input

              type="email"

              placeholder="📧 Enter email"

              value={registerData.email}

              onChange={event => setRegisterData({ ...registerData, email: event.target.value })}

              required

            />



            <input

              type="password"

              placeholder="🔒 Create password"

              value={registerData.password}

              onChange={event => setRegisterData({ ...registerData, password: event.target.value })}

              required

            />



            <input

              type="password"

              placeholder="🔒 Confirm password"

              value={registerData.confirmPassword}

              onChange={event => setRegisterData({ ...registerData, confirmPassword: event.target.value })}

              required

            />



            <button type="submit">📝 Register</button>

            <p id="registerMessage">{registerMessage}</p>



            <p className="register-existing">

              Already have an account?{' '}

              <button type="button" className="link-button" onClick={() => navigate('login')}>

                Login here

              </button>

            </p>

          </form>

        </section>

      )}



      {section === 'userDashboard' && currentUser && (

        <section className="section">

          <div className="profile-box">

            <h2>👤 User Profile</h2>

            <div className="profile-details">

              <div className="profile-card">

                <span className="profile-label">👤 Name</span>

                <span className="profile-value">{currentUser.name}</span>

              </div>

              <div className="profile-card">

                <span className="profile-label">🔑 Username</span>

                <span className="profile-value">{currentUser.username}</span>

              </div>

              <div className="profile-card">

                <span className="profile-label">📧 Email</span>

                <span className="profile-value">{currentUser.email}</span>

              </div>

            </div>

          </div>



          <div className="welcome-box">

            <h3>👋 Welcome, {currentUser.name}!</h3>

          </div>



          <div className="dashboard-content">

            <h3 className="dashboard-title">📚 My Borrowed Books</h3>



            <div id="borrowedBooks">

              {borrowedBooks.length === 0 ? (

                <div className="no-history">📚 No books borrowed yet.</div>

              ) : borrowedBooks.map(book => (

                <div className="admin-book" key={book.id + '-' + book.loan.id}>

                  <h3>📖 {book.title}</h3>

                  <p><b>Author:</b> {book.author}</p>

                  <p className="book-location"><b>📍 Location:</b> Block {book.block}, Floor {book.floor}, Shelf {book.shelf}</p>

                  <p><b>Borrowed on:</b> {formatDate(book.loan.borrowedDate)}</p>

                  <p>

                    <b>Return due date:</b>{' '}

                    <span className={book.loan.dueDate < getDateAfterDays(0) ? 'unavailable' : 'available'}>

                      {formatDate(book.loan.dueDate)}

                    </span>

                  </p>

                  <button onClick={() => returnBook(book.id)}>🔄 Return Book</button>

                </div>

              ))}

            </div>



            <h3 className="history-title">🕒 My Reservation Queue</h3>



            <div id="myReservations">

              {userReservations.length === 0 ? (

                <div className="no-history">You have no active reservations.</div>

              ) : userReservations.map(reservation => {

                const reservedBook = books.find(book => book.id === reservation.bookId)

                const queuePosition = reservations

                  .filter(item => item.bookId === reservation.bookId)

                  .findIndex(item => item.id === reservation.id) + 1



                return (

                  <div className="transaction reservation-card" key={reservation.id}>

                    <h3>📖 {reservedBook?.title || 'Book'}</h3>

                    <p><b>Your queue position:</b> {queuePosition}</p>

                    <p>

                      <b>Reserved on:</b>{' '}

                      {new Date(reservation.reservedAt).toLocaleDateString()}

                    </p>

                    <button

                      className="cancel-reservation"

                      onClick={() => cancelReservation(reservation.id)}

                    >

                      Cancel Reservation

                    </button>

                  </div>

                )

              })}

            </div>



            <h3 className="history-title">📋 Book Transaction History</h3>



            <div id="transactionHistory">

              {userTransactions.length === 0 ? (

                <div className="no-history">📋 No book transactions yet.</div>

              ) : userTransactions.map((item, index) => (

                <div className="transaction" key={index}>

                  <h3>📖 {item.bookTitle}</h3>

                  <p><b>Author:</b> {item.author}</p>

                  <p>

                    <b>Action:</b>{' '}

                    <span className={item.action.startsWith('Borrowed') ? 'borrowed' : 'returned'}>

                      {item.action}

                    </span>

                  </p>

                  <p><b>Date & Time:</b> {item.date}</p>

                  {item.dueDate && (

                    <p><b>Return due date:</b> {formatDate(item.dueDate)}</p>

                  )}

                </div>

              ))}

            </div>



            <button className="logout-button" onClick={logout}>🚪 Logout</button>

          </div>

        </section>

      )}



      {section === 'adminDashboard' && (

        <section className="section">

          <div className="admin-container">

            <h2>🔐 Admin Dashboard</h2>

            <h3 className="manage-title">📊 Library Overview</h3>
            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <span>📚 Book Titles</span>
                <strong>{books.length}</strong>
              </div>
              <div className="admin-stat-card">
                <span>📖 Total Copies</span>
                <strong>{books.reduce((sum, book) => sum + (Number(book.totalCopies) || 0), 0)}</strong>
              </div>
              <div className="admin-stat-card">
                <span>🟢 Available Copies</span>
                <strong>{books.reduce((sum, book) => sum + (Number(book.availableCopies) || 0), 0)}</strong>
              </div>
              <div className="admin-stat-card">
                <span>📕 Borrowed Copies</span>
                <strong>{books.reduce((sum, book) => sum + Math.max(0, (Number(book.totalCopies) || 0) - (Number(book.availableCopies) || 0)), 0)}</strong>
              </div>
              <div className="admin-stat-card">
                <span>⏳ Active Reservations</span>
                <strong>{reservations.length}</strong>
              </div>
            </div>

            <form className="admin-form" onSubmit={addBook}>

              <h3>➕ Add New Book</h3>



              <input

                placeholder="📖 Book Title"

                value={newBook.title}

                onChange={event => setNewBook({ ...newBook, title: event.target.value })}

                required

              />



              <input

                placeholder="✍️ Author"

                value={newBook.author}

                onChange={event => setNewBook({ ...newBook, author: event.target.value })}

                required

              />



              <input

                placeholder="📂 Category"

                value={newBook.category}

                onChange={event => setNewBook({ ...newBook, category: event.target.value })}

                required

              />



              <h4 className="location-form-title">📍 Book Location</h4>

              <input
                placeholder="🏢 Block (Example: A)"
                value={newBook.block}
                onChange={event => setNewBook({ ...newBook, block: event.target.value })}
                required
              />

              <input
                placeholder="🏬 Floor (Example: 1 or Ground)"
                value={newBook.floor}
                onChange={event => setNewBook({ ...newBook, floor: event.target.value })}
                required
              />

              <input
                placeholder="📚 Shelf (Example: A-03)"
                value={newBook.shelf}
                onChange={event => setNewBook({ ...newBook, shelf: event.target.value })}
                required
              />

              <label htmlFor="totalCopies">📚 Total number of copies:</label>

              <input

                id="totalCopies"

                type="number"

                min="1"

                step="1"

                value={newBook.totalCopies}

                onChange={event => setNewBook({ ...newBook, totalCopies: event.target.value })}

                required

              />



              <label htmlFor="bookPdf">📄 Upload Book PDF:</label>

              <input

                id="bookPdf"

                type="file"

                accept="application/pdf"

                onChange={event => setPdfFile(event.target.files[0] || null)}

              />



              <button type="submit">➕ Add Book</button>

            </form>



            <h3 className="manage-title">📚 Manage Books</h3>



            <div id="adminBookList">

              {books.length === 0 ? (

                <p>No books have been added.</p>

              ) : books.map(book => (

                <div className="admin-book" key={book.id}>

                  <h3>📖 {book.title}</h3>

                  <p><b>Author:</b> {book.author}</p>

                  <p><b>Category:</b> {book.category}</p>

                  <p className="book-location"><b>📍 Location:</b> Block {book.block}, Floor {book.floor}, Shelf {book.shelf}</p>

                  <p><b>Total copies:</b> {book.totalCopies}</p>

                  <p><b>Available copies:</b> {book.availableCopies}</p>

                  <p><b>Borrowed copies:</b> {book.totalCopies - book.availableCopies}</p>

                  <p>

                    <b>Waiting reservations:</b>{' '}

                    {reservations.filter(item => item.bookId === book.id).length}

                  </p>

                  <p><b>Status:</b> {book.availableCopies > 0 ? '🟢 Available' : '🔴 All copies borrowed'}</p>

                  <p><b>PDF:</b> {book.hasPdf ? '🟢 Available' : 'Not uploaded'}</p>

                  <button className="delete-button" onClick={() => deleteBook(book.id)}>

                    🗑️ Delete

                  </button>

                </div>

              ))}

            </div>

            <h3 className="manage-title">🧾 User Transaction History</h3>
            <div className="admin-transaction-wrapper">
              {transactions.length === 0 ? (
                <p className="no-admin-transactions">No user transactions have been recorded yet.</p>
              ) : (
                <table className="admin-transaction-table">
                  <thead>
                    <tr>
                      <th> S.No </th>
                      <th>User</th>
                      <th>Book</th>
                      <th>Action</th>
                      <th>Taken / Transaction Date</th>
                      <th>Due Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.slice().reverse().map((item, index) => {
                      const transactionUser = users.find(user => user.username === item.username)
                      const isOverdue = item.dueDate && new Date(item.dueDate + 'T23:59:59') < new Date() && item.action !== 'Returned'
                      return (
                        <tr key={item.id || `${item.username}-${item.bookTitle}-${item.date}-${index}`}>
                          <td>{index + 1}</td>
                          <td>{transactionUser?.name || item.username || 'Unknown'}</td>
                          <td>{item.bookTitle || '—'}</td>
                          <td><span className={isOverdue ? 'transaction-status overdue' : 'transaction-status'}>{isOverdue ? 'Overdue' : item.action || '—'}</span></td>
                          <td>{item.date || '—'}</td>
                          <td>{formatDate(item.dueDate)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <button className="logout-button" onClick={logout}>🚪 Logout</button>

          </div>

        </section>

      )}



      {preview && (

        <div className="pdf-modal" onClick={closePreview}>

          <div className="pdf-modal-content" onClick={event => event.stopPropagation()}>

            <div className="pdf-modal-header">

              <h3>📖 {preview.title}</h3>

              <button className="close-preview" onClick={closePreview}>❌ Close</button>

            </div>

            <iframe id="pdfFrame" src={preview.url + '#page=1'} title="Book PDF Preview" />

          </div>

        </div>

      )}



      <footer>

        <p>© 2026 Online Library Management System</p>

      </footer>

    </>

  )

}



export default App