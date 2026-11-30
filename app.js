require('dotenv').config();

var path = require('path');
var express = require('express');
var methodOverride = require('method-override');
var connectDB = require('./config/db');
var assignmentRoutes = require('./routes/assignments');
var { home } = require('./controllers/assignmentController');

var app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'node_modules')));

app.use((req, res, next) => {
  res.locals.title = 'AssTrack';
  res.locals.active = '';
  next();
});


app.get(['/', '/home'], home);
app.use('/assignments', assignmentRoutes);


app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page not found',
    heading: 'Page not found',
    message: 'That page doesn’t exist. Check the address or head back to your assignments.'
  });
});


app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', {
    title: 'Something went wrong',
    heading: 'Something went wrong',
    message: 'The server hit an error. Try again in a moment.'
  });
});


var PORT = process.env.PORT || 3000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`AssTrack running on port ${PORT}`));
});