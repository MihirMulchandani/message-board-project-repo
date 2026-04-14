'use strict';

const chai = require('chai');
const chaiHttp = require('chai-http');
const server = require('../server');

const assert = chai.assert;

chai.use(chaiHttp);

suite('Functional Tests', function () {

  let thread_id;
  let reply_id;

  // 1. Create thread
  test('Creating a new thread: POST request to /api/threads/{board}', function (done) {
    chai.request(server)
      .post('/api/threads/test')
      .send({ text: 'test thread', delete_password: 'pass' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  // 2. Get threads
  test('Viewing the 10 most recent threads with 3 replies each: GET request to /api/threads/{board}', function (done) {
    chai.request(server)
      .get('/api/threads/test')
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.isArray(res.body);
        assert.isAtMost(res.body.length, 10);

        thread_id = res.body[0]._id;

        if (res.body[0].replies) {
          assert.isAtMost(res.body[0].replies.length, 3);
        }

        done();
      });
  });

  // 3. Delete thread wrong password
  test('Deleting a thread with the incorrect password: DELETE request to /api/threads/{board}', function (done) {
    chai.request(server)
      .delete('/api/threads/test')
      .send({ thread_id, delete_password: 'wrong' })
      .end(function (err, res) {
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  // 4. Delete thread correct password
  test('Deleting a thread with the correct password: DELETE request to /api/threads/{board}', function (done) {
    chai.request(server)
      .delete('/api/threads/test')
      .send({ thread_id, delete_password: 'pass' })
      .end(function (err, res) {
        assert.equal(res.text, 'success');
        done();
      });
  });

  // 5. Report thread
  test('Reporting a thread: PUT request to /api/threads/{board}', function (done) {
    chai.request(server)
      .post('/api/threads/test')
      .send({ text: 'thread for report', delete_password: 'pass' })
      .end(function () {

        chai.request(server)
          .get('/api/threads/test')
          .end(function (err, res) {

            const id = res.body[0]._id;

            chai.request(server)
              .put('/api/threads/test')
              .send({ thread_id: id })
              .end(function (err, res) {
                assert.equal(res.text, 'reported');
                thread_id = id;
                done();
              });
          });
      });
  });

  // 6. Create reply
  test('Creating a new reply: POST request to /api/replies/{board}', function (done) {
    chai.request(server)
      .post('/api/replies/test')
      .send({ thread_id, text: 'reply test', delete_password: 'pass' })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        done();
      });
  });

  // 7. Get thread with replies
  test('Viewing a single thread with all replies: GET request to /api/replies/{board}', function (done) {
    chai.request(server)
      .get('/api/replies/test')
      .query({ thread_id })
      .end(function (err, res) {
        assert.equal(res.status, 200);
        assert.property(res.body, 'replies');

        reply_id = res.body.replies[0]._id;

        done();
      });
  });

  // 8. Delete reply wrong password
  test('Deleting a reply with the incorrect password: DELETE request to /api/replies/{board}', function (done) {
    chai.request(server)
      .delete('/api/replies/test')
      .send({ thread_id, reply_id, delete_password: 'wrong' })
      .end(function (err, res) {
        assert.equal(res.text, 'incorrect password');
        done();
      });
  });

  // 9. Delete reply correct password
  test('Deleting a reply with the correct password: DELETE request to /api/replies/{board}', function (done) {
    chai.request(server)
      .delete('/api/replies/test')
      .send({ thread_id, reply_id, delete_password: 'pass' })
      .end(function (err, res) {
        assert.equal(res.text, 'success');
        done();
      });
  });

  // 10. Report reply
  test('Reporting a reply: PUT request to /api/replies/{board}', function (done) {
    chai.request(server)
      .put('/api/replies/test')
      .send({ thread_id, reply_id })
      .end(function (err, res) {
        assert.equal(res.text, 'reported');
        done();
      });
  });

});