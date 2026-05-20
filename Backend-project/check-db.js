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
  
  // Check users table structure first
  db.query("DESCRIBE users", (err, desc) => {
    if (err) {
      console.error("Describe error:", err);
      process.exit(1);
    }
    console.log("\n=== Users table structure ===");
    desc.forEach(col => console.log(`${col.Field} - ${col.Type}`));
    
    // Now check actual users
    db.query("SELECT * FROM users", (err, results) => {
      if (err) {
        console.error("Select error:", err);
        process.exit(1);
      }
      console.log("\n=== Users in database ===");
      console.log(`Total users: ${results.length}`);
      results.forEach((u, i) => {
        const fields = Object.keys(u).join(', ');
        console.log(`${i+1}. Fields: { ${fields} }`);
        console.log(`   Username: '${u.Username}', Password: ${u.Password.substring(0, 30)}...`);
      });
      
      // Check tables exist
      db.query("SHOW TABLES", (err, tables) => {
        if (err) console.error("Tables error:", err);
        else {
          console.log("\n=== All tables ===");
          tables.forEach(t => console.log(Object.values(t)[0]));
        }
        db.end();
        process.exit(0);
      });
    });
  });
});
