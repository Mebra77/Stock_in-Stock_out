const bcrypt = require('bcryptjs');
const mysql = require('mysql2');

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "Garage_service"
});

db.connect((err) => {
  if (err) {
    console.error("DB connection failed:", err);
    process.exit(1);
  }
  console.log("Connected to MySQL");
  
  // Clear existing test user
  db.query("DELETE FROM users WHERE Username = 'testuser'", (err) => {
    if (err) console.error("Delete error:", err);
    
    // Test registration
    const testPassword = "test123";
    bcrypt.hash(testPassword, 10, (err, hash) => {
      if (err) {
        console.error("Hash error:", err);
        process.exit(1);
      }
      console.log("Hashed password:", hash);
      
      db.query(
        "INSERT INTO users (Username, Password) VALUES (?, ?)",
        ["testuser", hash],
        (err, result) => {
          if (err) {
            console.error("Insert error:", err);
            process.exit(1);
          }
          console.log("User inserted with ID:", result.insertId);
          
          // Now test login
          db.query("SELECT * FROM users WHERE Username = 'testuser'", (err, users) => {
            if (err) {
              console.error("Select error:", err);
              process.exit(1);
            }
            console.log("Found user:", users[0].Username);
            console.log("Stored hash:", users[0].Password);
            
            bcrypt.compare(testPassword, users[0].Password, (err, isValid) => {
              if (err) {
                console.error("Compare error:", err);
                process.exit(1);
              }
              console.log("Password valid?", isValid);
              
              if (isValid) {
                console.log("SUCCESS: Login would work!");
              } else {
                console.log("FAIL: Password comparison failed");
              }
              
              db.end();
              process.exit(0);
            });
          });
        }
      );
    });
  });
});
