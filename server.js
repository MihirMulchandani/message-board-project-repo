'use strict';
require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { MongoClient } = require('mongodb');
const helmet = require('helmet');

const apiRoutes = require('./routes/api.js');
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner');

const app = express();

// 🔒 SECURITY (required for FCC)
app.use(helmet.frameguard({ action: 'sameorigin' }));
app.use(helmet.dnsPrefetchControl());
app.use(helmet.referrerPolicy({ policy: 'same-origin' }));

app.use('/public', express.static(process.cwd() + '/public'));
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Frontend routes
app.route('/b/:board/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/board.html');
  });

app.route('/b/:board/:threadid')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/thread.html');
  });

app.route('/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// FCC testing
fccTestingRoutes(app);

// 🧠 DB setup
let db;

// middleware to ensure DB ready
app.use((req, res, next) => {
  if (!db) return res.status(503).send('DB not ready');
  next();
});

// attach routes (using getter)
apiRoutes(app, () => db);

// 404 handler
app.use((req, res) => {
  res.status(404).type('text').send('Not Found');
});

// 🔥 CONNECT DB + START SERVER
MongoClient.connect(process.env.DB)
  .then(client => {
    db = client.db();
    console.log("Connected to DB");

    // start server ONLY if not testing
    if (!module.parent) {
      const listener = app.listen(process.env.PORT || 3000, function () {
        console.log('Your app is listening on port ' + listener.address().port);
      });
    }

    // run tests
    if (process.env.NODE_ENV === 'test') {
      console.log('Running Tests...');
      setTimeout(() => {
        try {
          runner.run();
        } catch (e) {
          console.log('Tests are not valid:');
          console.error(e);
        }
      }, 1500);
    }

  })
  .catch(err => console.error(err));

// export app for testing
module.exports = app;