'use strict';

const { ObjectId } = require('mongodb');

module.exports = function (app, getDb) {

  // ================= THREADS =================

  // CREATE THREAD
  app.post('/api/threads/:board', async (req, res) => {
    const db = getDb();
    const { text, delete_password } = req.body;
    const board = req.params.board;

    await db.collection(board).insertOne({
      text,
      delete_password,
      created_on: new Date(),
      bumped_on: new Date(),
      reported: false,
      replies: []
    });

    res.redirect('/b/' + board + '/');
  });

  // GET THREADS
  app.get('/api/threads/:board', async (req, res) => {
    const db = getDb();

    const threads = await db.collection(req.params.board)
      .find({})
      .sort({ bumped_on: -1 })
      .limit(10)
      .toArray();

    const result = threads.map(t => ({
      _id: t._id,
      text: t.text,
      created_on: t.created_on,
      bumped_on: t.bumped_on,
      replies: t.replies.slice(-3).map(r => ({
        _id: r._id,
        text: r.text,
        created_on: r.created_on
      }))
    }));

    res.json(result);
  });

  // DELETE THREAD
  app.delete('/api/threads/:board', async (req, res) => {
    const db = getDb();
    const { thread_id, delete_password } = req.body;

    const thread = await db.collection(req.params.board)
      .findOne({ _id: new ObjectId(thread_id) });

    if (!thread || thread.delete_password !== delete_password) {
      return res.send('incorrect password');
    }

    await db.collection(req.params.board)
      .deleteOne({ _id: new ObjectId(thread_id) });

    res.send('success');
  });

  // REPORT THREAD
  app.put('/api/threads/:board', async (req, res) => {
    const db = getDb();

    await db.collection(req.params.board).updateOne(
      { _id: new ObjectId(req.body.thread_id) },
      { $set: { reported: true } }
    );

    res.send('reported');
  });

  // ================= REPLIES =================

  // CREATE REPLY
  app.post('/api/replies/:board', async (req, res) => {
    const db = getDb();
    const { thread_id, text, delete_password } = req.body;

    const reply = {
      _id: new ObjectId(),
      text,
      delete_password,
      created_on: new Date(),
      reported: false
    };

    await db.collection(req.params.board).updateOne(
      { _id: new ObjectId(thread_id) },
      {
        $push: { replies: reply },
        $set: { bumped_on: new Date() }
      }
    );

    res.redirect('/b/' + req.params.board + '/' + thread_id);
  });

  // GET REPLIES
  app.get('/api/replies/:board', async (req, res) => {
    const db = getDb();

    const thread = await db.collection(req.params.board)
      .findOne({ _id: new ObjectId(req.query.thread_id) });

    const result = {
      _id: thread._id,
      text: thread.text,
      created_on: thread.created_on,
      bumped_on: thread.bumped_on,
      replies: thread.replies.map(r => ({
        _id: r._id,
        text: r.text,
        created_on: r.created_on
      }))
    };

    res.json(result);
  });

  // DELETE REPLY
  app.delete('/api/replies/:board', async (req, res) => {
    const db = getDb();
    const { thread_id, reply_id, delete_password } = req.body;

    const thread = await db.collection(req.params.board)
      .findOne({ _id: new ObjectId(thread_id) });

    const reply = thread.replies.find(r => r._id.toString() === reply_id);

    if (!reply || reply.delete_password !== delete_password) {
      return res.send('incorrect password');
    }

    await db.collection(req.params.board).updateOne(
      { _id: new ObjectId(thread_id), "replies._id": new ObjectId(reply_id) },
      { $set: { "replies.$.text": "[deleted]" } }
    );

    res.send('success');
  });

  // REPORT REPLY
  app.put('/api/replies/:board', async (req, res) => {
    const db = getDb();
    const { thread_id, reply_id } = req.body;

    await db.collection(req.params.board).updateOne(
      { _id: new ObjectId(thread_id), "replies._id": new ObjectId(reply_id) },
      { $set: { "replies.$.reported": true } }
    );

    res.send('reported');
  });

};