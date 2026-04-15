import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({extended:true}));

//setting up database connection pool
const pool = mysql.createPool({
    host: "x71wqc4m22j8e3ql.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "v52jmyrszyt483zw",
    password: "w6ejewgwlbi4h5sv",
    database: "psh9zaql9dug5k0y",
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.post("/author/new", async function(req, res){
  let fName = req.body.fName;
  let lName = req.body.lName;
  let birthDate = req.body.birthDate;
  let sql = `INSERT INTO q_authors
             (firstName, lastName, dob)
              VALUES (?, ?, ?)`;
  let params = [fName, lName, birthDate];
  const [rows] = await pool.query(sql, params);
  res.render("newAuthor", 
             {"message": "Author added!"});
});

app.get('/author/new', (req, res) => {
   res.render('newAuthor')
});

app.get("/authors", async function(req, res){
  let sort = req.query.sort || "lastName";
  let order = req.query.order === "desc" ? "DESC" : "ASC";

  // Whitelist allowed columns to prevent SQL injection
  const allowedSorts = ["firstName", "lastName", "dob"];
  if (!allowedSorts.includes(sort)) sort = "lastName";

  let sql = `
    SELECT *
    FROM q_authors
    ORDER BY ${sort} ${order}
  `;

  const [rows] = await pool.query(sql);

  res.render("authorList", { authors: rows, sort, order });
});


app.get("/author/edit", async function(req, res){


 let authorId = req.query.authorId;


 let sql = `SELECT *, 
        DATE_FORMAT(dob, '%Y-%m-%d') dobISO
        FROM q_authors
        WHERE authorId =  ${authorId}`;
 const [rows] = await pool.query(sql);
 res.render("editAuthor", {"authorInfo":rows});
});

app.get("/author/delete", async function(req, res){


 let authorId = req.query.authorId;

 let sql = `DELETE 
        FROM q_authors
        WHERE authorId =  ?`;
 const [rows] = await pool.query(sql, [authorId]);
 res.redirect("/authors");
});

app.post("/author/edit", async function(req, res){
  let sql = `UPDATE q_authors
            SET firstName = ?,
                lastName = ?,
                dob = ?,
                sex = ?
            WHERE authorId =  ?`;


  let params = [req.body.fName,  
              req.body.lName, req.body.dob, 
              req.body.sex,req.body.authorId];         
  const [rows] = await pool.query(sql,params);
  res.redirect("/authors");
});

app.get("/quotes", async function(req, res){
  let sort = req.query.sort || "quoteId";
  let order = req.query.order === "desc" ? "DESC" : "ASC";

  const allowedSorts = ["quote", "firstName", "category", "likes"];
  if (!allowedSorts.includes(sort)) sort = "quoteId";

  let sql = `
    SELECT q.quoteId, q.quote, q.category, q.likes,
           a.firstName, a.lastName
    FROM q_quotes q
    JOIN q_authors a ON q.authorId = a.authorId
    ORDER BY ${sort} ${order}
  `;

  const [rows] = await pool.query(sql);

  res.render("quoteList", { quotes: rows, sort, order });
});


app.get("/quote/edit", async function(req, res){
  let quoteId = req.query.quoteId;

  let sql = `
    SELECT *
    FROM q_quotes
    WHERE quoteId = ?
  `;
  const [rows] = await pool.query(sql, [quoteId]);

  // Also load authors for dropdown
  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName
  `);

  res.render("editQuote", { quoteInfo: rows[0], authors });
});

app.post("/quote/edit", async function(req, res){
  let sql = `
    UPDATE q_quotes
    SET quote = ?,
        authorId = ?,
        category = ?,
        likes = ?
    WHERE quoteId = ?
  `;

  let params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes,
    req.body.quoteId
  ];

  await pool.query(sql, params);
  res.redirect("/quotes");
});

app.get("/quote/new", async (req, res) => {
  const [authors] = await pool.query(`
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName
  `);

  res.render("newQuote", { authors });
});

app.post("/quote/new", async (req, res) => {
  let sql = `
    INSERT INTO q_quotes (quote, authorId, category, likes)
    VALUES (?, ?, ?, ?)
  `;

  let params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes
  ];

  await pool.query(sql, params);

  res.render("newQuote", { authors: [], message: "Quote added!" });
});


app.get("/quote/delete", async function(req, res){
  let quoteId = req.query.quoteId;

  let sql = `DELETE FROM q_quotes WHERE quoteId = ?`;
  await pool.query(sql, [quoteId]);

  res.redirect("/quotes");
});


app.get('/', (req, res) => {
   res.render('index')
});

app.get("/dbTest", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM q_quotes");
  res.send(rows);
});
//dbTest

app.listen(3000, ()=>{
    console.log("Express server running")
})