var Assignment = require('../models/Assignment');

var TIMEZONE = 'America/Toronto';             // used to decide what "today" is
var DAY_MS = 24 * 60 * 60 * 1000;
var STATUSES = ['Not Started', 'In Progress', 'Completed'];

// Short messages shown after a redirect (whitelisted so the URL can't inject text)
const MESSAGES = {
  created: 'Assignment added.',
  updated: 'Changes saved.',
  deleted: 'Assignment deleted.'
};

function todayStart() {
  const iso = new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE }); // YYYY-MM-DD
  return Date.parse(iso + 'T00:00:00Z');
}

// Human-friendly deadline text, e.g. "Due tomorrow" or "3 days overdue"
function dueText(daysLeft, done) {
  if (done) return 'Completed';
  if (daysLeft < 0) return `${-daysLeft} day${daysLeft === -1 ? '' : 's'} overdue`;
  if (daysLeft === 0) return 'Due today';
  if (daysLeft === 1) return 'Due tomorrow';
  return `Due in ${daysLeft} days`;
}

// Adds display fields to a plain assignment object
function decorate(a, today) {
  const due = new Date(a.dueDate);
  const dueMidnight = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const daysLeft = Math.round((dueMidnight - today) / DAY_MS);
  const done = a.status === 'Completed';
  return {
    ...a,
    done,
    daysLeft,
    overdue: !done && daysLeft < 0,
    soon: !done && daysLeft >= 0 && daysLeft <= 3,
    dueLabel: due.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }),
    dueText: dueText(daysLeft, done)
  };
}

// Only accept the fields we expect from the form
function pickFields(body) {
  const t = (v) => (typeof v === 'string' ? v.trim() : '');
  return {
    title: t(body.title),
    course: t(body.course),
    dueDate: t(body.dueDate),
    priority: t(body.priority) || undefined,
    status: t(body.status) || undefined,
    notes: t(body.notes)
  };
}

// Turns a database document into the plain values the form fields need
function toFormValues(doc) {
  return {
    title: doc.title,
    course: doc.course,
    dueDate: new Date(doc.dueDate).toISOString().slice(0, 10), // YYYY-MM-DD for <input type="date">
    priority: doc.priority,
    status: doc.status,
    notes: doc.notes || ''
  };
}

// Escape user text before using it in a regular expression
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Pulls readable messages out of a Mongoose validation error
function validationMessages(err) {
  return Object.values(err.errors).map((e) => e.message);
}

function notFound(res) {
  return res.status(404).render('error', {
    title: 'Assignment not found',
    heading: 'Assignment not found',
    message: 'This assignment may have been deleted.'
  });
}

// An invalid id in the URL throws a CastError, so treat that as "not found"
function handleError(err, res, next) {
  if (err.name === 'CastError') return notFound(res);
  next(err);
}

/* ---------- home ---------- */

exports.home = async (req, res, next) => {
  try {
    const today = todayStart();
    const docs = await Assignment.find({ status: { $ne: 'Completed' } })
      .sort({ dueDate: 1 })
      .limit(4)
      .lean();
    res.render('home', {
      title: 'AssTrack',
      active: 'home',
      upcoming: docs.map((d) => decorate(d, today))
    });
  } catch (err) {
    next(err);
  }
};

/* ---------- READ: list all (with search + status filter) ---------- */

exports.list = async (req, res, next) => {
  try {
    const today = todayStart();
    const q = String(req.query.q || '').trim();
    const status = STATUSES.includes(req.query.status) ? req.query.status : '';

    // Build the filter from the search box and status dropdown
    const filter = {};
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { course: rx }];
    }

    const [found, everything] = await Promise.all([
      Assignment.find(filter).lean(),
      Assignment.find({}, 'status dueDate').lean()
    ]);

    // Unfinished work first, then by soonest due date
    const items = found
      .map((a) => decorate(a, today))
      .sort((a, b) => Number(a.done) - Number(b.done) || new Date(a.dueDate) - new Date(b.dueDate));

    const all = everything.map((a) => decorate(a, today));
    const stats = {
      total: all.length,
      inProgress: all.filter((a) => a.status === 'In Progress').length,
      overdue: all.filter((a) => a.overdue).length,
      completed: all.filter((a) => a.done).length
    };

    res.render('index', {
      title: 'Assignments',
      active: 'list',
      items,
      stats,
      q,
      status,
      statuses: STATUSES,
      message: MESSAGES[req.query.msg] || null
    });
  } catch (err) {
    next(err);
  }
};

/* ---------- CREATE ---------- */

// Show the empty form
exports.addForm = (req, res) => {
  res.render('add', {
    title: 'Add assignment',
    active: 'add',
    values: { title: '', course: '', dueDate: '', priority: 'Medium', status: 'Not Started', notes: '' },
    errors: []
  });
};

// Save the new assignment
exports.create = async (req, res, next) => {
  try {
    await Assignment.create(pickFields(req.body));
    res.redirect('/assignments?msg=created');
  } catch (err) {
    if (err.name === 'ValidationError') {
      // Re-show the form with the user's input and what to fix
      return res.status(400).render('add', {
        title: 'Add assignment',
        active: 'add',
        values: pickFields(req.body),
        errors: validationMessages(err)
      });
    }
    next(err);
  }
};

/* ---------- UPDATE ---------- */

// Show the form pre-filled with the existing assignment
exports.editForm = async (req, res, next) => {
  try {
    const doc = await Assignment.findById(req.params.id).lean();
    if (!doc) return notFound(res);
    res.render('edit', {
      title: 'Edit assignment',
      active: '',
      id: doc._id,
      values: toFormValues(doc),
      errors: []
    });
  } catch (err) {
    handleError(err, res, next);
  }
};

// Save the changes
exports.update = async (req, res, next) => {
  try {
    const updated = await Assignment.findByIdAndUpdate(req.params.id, pickFields(req.body), {
      new: true,
      runValidators: true // apply schema rules on updates too
    });
    if (!updated) return notFound(res);
    res.redirect('/assignments?msg=updated');
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).render('edit', {
        title: 'Edit assignment',
        active: '',
        id: req.params.id,
        values: pickFields(req.body),
        errors: validationMessages(err)
      });
    }
    handleError(err, res, next);
  }
};

/* ---------- DELETE ---------- */

// The confirmation happens in the browser (Bootstrap modal) before this route is called
exports.remove = async (req, res, next) => {
  try {
    const deleted = await Assignment.findByIdAndDelete(req.params.id);
    if (!deleted) return notFound(res);
    res.redirect('/assignments?msg=deleted');
  } catch (err) {
    handleError(err, res, next);
  }
};
