// Import Node.js's built-in HTTP module
const http = require("http");

// Create the server
const server = http.createServer((req, res) => {
  // Handle incoming requests
  res.end("Welcome to the Ledger backend!");
});

// Start listening for requests
server.listen(3000, () => {
  console.log("Server API running succesfully today");
});
