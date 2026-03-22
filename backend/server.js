const express = require("express");

const categoriesRoutes = require("./routes/categories");
const listingsRoutes = require("./routes/listings");
const authRoutes = require("./routes/auth");


const app = express();

app.use(express.json());

app.use("/categories", categoriesRoutes);
app.use("/listings", listingsRoutes);

app.get("/", (req, res) => {
  res.send("Avito clone API");
});

app.listen(3000, () => {
  console.log("Server started on http://localhost:3000");
});
app.use("/uploads", express.static("uploads"));
