# CGPA Converter & Result Analyzer

A comprehensive, production-ready web application designed for students and administrators to extract results from transcript images or PDF files using OCR (Tesseract.js), edit/confirm the results, calculate GPAs and overall CGPA, run predictions, and export the analysis to PDF or Excel.

## Tech Stack

### Frontend
- **Framework**: React.js (Vite)
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **Forms**: React Hook Form
- **File Upload**: React Dropzone
- **Charts**: Recharts
- **Exporting**: jsPDF + html2canvas (PDF), SheetJS (Excel)
- **HTTP Client**: Axios

### Backend
- **Platform**: Node.js + Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT-based (Student + Admin roles)
- **OCR Engine**: Tesseract.js
- **File Upload**: Multer

---

## Directory Structure

```text
cgpa-analyzer/ (cgpa-converter)
├── client/                          # React Frontend (Vite)
│   ├── public/
│   │   └── logo.svg
│   ├── src/
│   │   ├── main.jsx                 # React entry point
│   │   ├── App.jsx                  # Root app with routing, theme context
│   │   ├── index.css                # Tailwind base + custom CSS variables
│   │   ├── api/
│   │   │   └── axiosInstance.js     # Axios configuration
│   │   ├── context/
│   │   │   ├── AuthContext.jsx      # Global auth state
│   │   │   └── ThemeContext.jsx     # Dark/light mode toggle
│   │   ├── hooks/
│   │   │   ├── useAuth.js           # Auth Hook
│   │   │   └── useTheme.js          # Theme Hook
│   │   ├── utils/
│   │   │   ├── gpaCalculator.js     # GPA/CGPA mathematical calculations
│   │   │   ├── pdfExport.js         # PDF generation (jsPDF + html2canvas)
│   │   │   └── excelExport.js       # Excel generation (xlsx)
│   │   ├── pages/                   # Application Pages
│   │   └── components/              # Shared visual components
│   └── package.json
│
├── server/                          # Node.js Backend
│   ├── server.js                    # Express app entry
│   ├── config/
│   │   └── db.js                    # Database connection
│   ├── models/                      # Database Schemas
│   ├── routes/                      # API Endpoints
│   ├── controllers/                 # Express route controllers
│   ├── middleware/                  # Middlewares (auth, admin, upload, err)
│   ├── utils/                       # Core engine calculations, OCR parser, AI logic
│   ├── uploads/                     # File upload folder
│   └── package.json
```

## Running the Application

### Backend Setup
1. Navigate to the `server` directory: `cd server`
2. Install dependencies: `npm install`
3. Configure your environment variables in `.env` (use `.env.example` as a template).
4. Run the server: `npm run dev` or `node server.js`

### Frontend Setup
1. Navigate to the `client` directory: `cd client`
2. Install dependencies: `npm install`
3. Run the development server: `npm run dev`
4. Open your browser and navigate to `http://localhost:5173`
