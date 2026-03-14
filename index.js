require('dotenv').config();
const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
    VendorOS API is running        
    ENV  : ${process.env.NODE_ENV}             
    PORT : ${PORT}                       
    URL  : http://localhost:${PORT}/api/v1
  `);
});