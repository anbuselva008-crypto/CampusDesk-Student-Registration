import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL ||
  'http://localhost:8081/student-registration/backend/students.php';

const EMPTY_FORM = {
  full_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  gender: '',
  course: '',
};

const FIELD_LABELS = {
  full_name: 'Full name',
  email: 'Email address',
  phone_number: 'Phone number',
  date_of_birth: 'Date of birth',
  gender: 'Gender',
  course: 'Course',
};

function validateStudentForm(form) {
  const data = Object.fromEntries(
    Object.entries(form).map(([field, value]) => [field, value.trim()]),
  );
  const errors = {};

  Object.entries(FIELD_LABELS).forEach(([field, label]) => {
    if (!data[field]) errors[field] = `${label} is required.`;
  });

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (data.phone_number && !/^\d{10}$/.test(data.phone_number)) {
    errors.phone_number = 'Phone number must contain exactly 10 digits.';
  }
  if (data.date_of_birth) {
    const date = new Date(`${data.date_of_birth}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date_of_birth)
      || Number.isNaN(date.getTime())
      || date.toISOString().slice(0, 10) !== data.date_of_birth) {
      errors.date_of_birth = 'Enter a valid date of birth.';
    } else if (data.date_of_birth > todayString()) {
      errors.date_of_birth = 'Date of birth cannot be in the future.';
    }
  }
  if (data.gender && !['Male', 'Female', 'Other'].includes(data.gender)) {
    errors.gender = 'Select a valid gender.';
  }
  if (data.full_name.length > 100) errors.full_name = 'Full name must be 100 characters or fewer.';
  if (data.email.length > 150) errors.email = 'Email address must be 150 characters or fewer.';
  if (data.course.length > 100) errors.course = 'Course must be 100 characters or fewer.';

  return { data, errors };
}

function Icon({ name, size = 18 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v15M8 7h8M8 11h7" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <><path d="M7 3H5a2 2 0 0 0-2 2c0 8.84 7.16 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 2a14 14 0 0 1-6-6l2-2z" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" /></>,
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

function formatDate(value) {
  if (!value) return '—';
  const datePart = String(value).slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return datePart;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).format(parsed);
}

function getInitials(name = '') {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
    .map((part) => part[0].toUpperCase()).join('') || 'ST';
}

function todayString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function StudentModal({ student, onClose, onSave, saving, fieldErrors, apiError, onFieldChange }) {
  const [form, setForm] = useState(() => student ? {
    full_name: student.full_name || '',
    email: student.email || '',
    phone_number: student.phone_number || '',
    date_of_birth: String(student.date_of_birth || '').slice(0, 10),
    gender: student.gender || '',
    course: student.course || '',
  } : EMPTY_FORM);

  const updateField = (event) => {
    const { name, value } = event.target;
    const nextValue = name === 'phone_number' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setForm((current) => ({ ...current, [name]: nextValue }));
    onFieldChange(name);
  };

  const submit = (event) => {
    event.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">STUDENT DIRECTORY</span>
            <h2 id="modal-title">{student ? 'Edit student' : 'Register a student'}</h2>
            <p>{student ? 'Update the student information below.' : 'Enter the details to add a student to your directory.'}</p>
          </div>
          <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" />
          </button>
        </div>

        {apiError && <div className="form-alert" role="alert">{apiError}</div>}

        <form onSubmit={submit} noValidate>
          <div className="form-grid">
            <label className="form-field full-width">
              <span>Full name <b>*</b></span>
              <input name="full_name" value={form.full_name} onChange={updateField}
                placeholder="e.g. Ananya Sharma" autoComplete="name" maxLength="100" required
                aria-invalid={Boolean(fieldErrors.full_name)} aria-describedby={fieldErrors.full_name ? 'full-name-error' : undefined} />
              {fieldErrors.full_name && <small id="full-name-error" className="field-error">{fieldErrors.full_name}</small>}
            </label>

            <label className="form-field">
              <span>Email address <b>*</b></span>
              <div className="input-with-icon"><Icon name="mail" size={17} /><input name="email" type="email"
                value={form.email} onChange={updateField} placeholder="name@example.com"
                autoComplete="email" maxLength="150" required aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined} /></div>
              {fieldErrors.email && <small id="email-error" className="field-error">{fieldErrors.email}</small>}
            </label>

            <label className="form-field">
              <span>Phone number <b>*</b></span>
              <div className="input-with-icon"><Icon name="phone" size={17} /><input name="phone_number"
                type="tel" inputMode="numeric" pattern="[0-9]{10}" value={form.phone_number}
                onChange={updateField} placeholder="e.g. 9876543210" autoComplete="tel"
                maxLength="10" required aria-invalid={Boolean(fieldErrors.phone_number)}
                aria-describedby={fieldErrors.phone_number ? 'phone-error' : undefined} /></div>
              {fieldErrors.phone_number && <small id="phone-error" className="field-error">{fieldErrors.phone_number}</small>}
            </label>

            <label className="form-field">
              <span>Date of birth <b>*</b></span>
              <input name="date_of_birth" type="date" value={form.date_of_birth}
                onChange={updateField} max={todayString()} required aria-invalid={Boolean(fieldErrors.date_of_birth)}
                aria-describedby={fieldErrors.date_of_birth ? 'dob-error' : undefined} />
              {fieldErrors.date_of_birth && <small id="dob-error" className="field-error">{fieldErrors.date_of_birth}</small>}
            </label>

            <label className="form-field">
              <span>Gender <b>*</b></span>
              <select name="gender" value={form.gender} onChange={updateField} required
                aria-invalid={Boolean(fieldErrors.gender)}
                aria-describedby={fieldErrors.gender ? 'gender-error' : undefined}>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              {fieldErrors.gender && <small id="gender-error" className="field-error">{fieldErrors.gender}</small>}
            </label>

            <label className="form-field full-width">
              <span>Course <b>*</b></span>
              <input name="course" value={form.course} onChange={updateField}
                placeholder="e.g. B.E. Computer Science and Engineering" maxLength="100" required
                aria-invalid={Boolean(fieldErrors.course)}
                aria-describedby={fieldErrors.course ? 'course-error' : undefined} />
              {fieldErrors.course && <small id="course-error" className="field-error">{fieldErrors.course}</small>}
            </label>
          </div>

          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={onClose} disabled={saving}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? <><span className="button-spinner" /> Saving...</> : <><Icon name="plus" size={17} /> {student ? 'Save changes' : 'Register student'}</>}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('All genders');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [toast, setToast] = useState('');
  const [toastType, setToastType] = useState('success');
  const [deletingId, setDeletingId] = useState(null);
  const toastTimer = useRef(null);
  const saveInProgress = useRef(false);

  const showToast = useCallback((message, type = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    setToastType(type);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const request = useCallback(async (url, options = {}) => {
    let response;
    try {
      response = await fetch(url, options);
    } catch {
      throw new Error('Could not reach the PHP API. Check that Apache and MySQL are running.');
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error(`The server returned an unreadable response (HTTP ${response.status}).`);
    }

    if (!response.ok || payload.success === false) {
      const error = new Error(payload.message || `Request failed with status ${response.status}.`);
      error.fieldErrors = payload.errors || {};
      throw error;
    }
    return payload;
  }, []);

  const loadStudents = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setLoadError('');
    try {
      const payload = await request(API_URL);
      setStudents(Array.isArray(payload.data) ? payload.data : []);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { loadStudents(); }, [loadStudents]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch = !term || [student.full_name, student.email, student.phone_number, student.course]
        .some((value) => String(value || '').toLowerCase().includes(term));
      const matchesGender = genderFilter === 'All genders' || student.gender === genderFilter;
      return matchesSearch && matchesGender;
    });
  }, [students, search, genderFilter]);

  const maleCount = students.filter((student) => String(student.gender).toLowerCase() === 'male').length;
  const femaleCount = students.filter((student) => String(student.gender).toLowerCase() === 'female').length;
  const courseCount = new Set(students.map((student) => String(student.course || '').trim().toLowerCase()).filter(Boolean)).size;

  const openCreate = () => {
    setEditingStudent(null);
    setFieldErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditingStudent(student);
    setFieldErrors({});
    setApiError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingStudent(null);
    setFieldErrors({});
    setApiError('');
  };

  const saveStudent = async (form) => {
    if (saveInProgress.current) return;
    setFieldErrors({});
    setApiError('');
    const { data, errors } = validateStudentForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    saveInProgress.current = true;
    setSaving(true);
    const isEditing = Boolean(editingStudent);
    const url = isEditing ? `${API_URL}?id=${encodeURIComponent(editingStudent.id)}` : API_URL;

    try {
      const payload = await request(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      setModalOpen(false);
      setEditingStudent(null);
      showToast(payload.message || (isEditing ? 'Student updated successfully.' : 'Student registered successfully.'));
      await loadStudents(false);
    } catch (error) {
      setApiError(error.message);
      setFieldErrors(error.fieldErrors || {});
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  };

  const deleteStudent = async (student) => {
    const confirmed = window.confirm(`Delete ${student.full_name}'s record? This action cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(student.id);
    try {
      const payload = await request(`${API_URL}?id=${encodeURIComponent(student.id)}`, { method: 'DELETE' });
      showToast(payload.message || 'Student deleted successfully.');
      await loadStudents(false);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#top" aria-label="CampusDesk home">
            <span className="brand-mark"><Icon name="book" size={22} /></span>
            <span className="brand-name">Campus<span>Desk</span></span>
          </a>
          <div className="topbar-right">
            <span className="topbar-label">STUDENT MANAGEMENT</span>
            <span className="profile-avatar">AS</span>
          </div>
        </div>
      </header>

      <main className="main-content" id="top">
        <section className="page-intro">
          <div>
            <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={13} /><strong>Students</strong></div>
            <span className="eyebrow">OVERVIEW</span>
            <h1>Student directory</h1>
            <p className="page-subtitle">Manage registrations and keep student information in one place.</p>
          </div>
          <button className="button button-primary add-student-button" onClick={openCreate}>
            <Icon name="plus" size={18} /> Add student
          </button>
        </section>

        <section className="stats-grid" aria-label="Student statistics">
          <article className="stat-card">
            <div className="stat-icon stat-icon-blue"><Icon name="users" size={20} /></div>
            <div className="stat-copy"><span>Total students</span><strong>{students.length}</strong><small>Registered records</small></div>
          </article>
          <article className="stat-card">
            <div className="stat-icon stat-icon-violet"><Icon name="user" size={20} /></div>
            <div className="stat-copy"><span>Male students</span><strong>{maleCount}</strong><small>In the directory</small></div>
          </article>
          <article className="stat-card">
            <div className="stat-icon stat-icon-rose"><Icon name="user" size={20} /></div>
            <div className="stat-copy"><span>Female students</span><strong>{femaleCount}</strong><small>In the directory</small></div>
          </article>
          <article className="stat-card">
            <div className="stat-icon stat-icon-amber"><Icon name="book" size={20} /></div>
            <div className="stat-copy"><span>Courses</span><strong>{courseCount}</strong><small>Unique courses</small></div>
          </article>
        </section>

        <section className="directory-panel">
          <div className="panel-heading">
            <div>
              <h2>All students</h2>
              <p>View, search and manage registered student records.</p>
            </div>
            <span className="record-count">{filteredStudents.length} {filteredStudents.length === 1 ? 'record' : 'records'}</span>
          </div>

          <div className="table-toolbar">
            <label className="search-box">
              <Icon name="search" size={18} />
              <input value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email, phone or course..." aria-label="Search students" />
              {search && <button type="button" className="clear-search" onClick={() => setSearch('')} aria-label="Clear search"><Icon name="close" size={15} /></button>}
            </label>
            <div className="toolbar-actions">
              <select className="filter-select" aria-label="Filter by gender" value={genderFilter}
                onChange={(event) => setGenderFilter(event.target.value)}>
                <option>All genders</option><option>Male</option><option>Female</option><option>Other</option>
              </select>
              <button className="icon-button refresh-button" onClick={() => loadStudents()} aria-label="Refresh student list" title="Refresh"><Icon name="refresh" size={18} /></button>
            </div>
          </div>

          {loadError && (
            <div className="load-error" role="alert">
              <div><strong>Couldn't load student records</strong><span>{loadError}</span></div>
              <button className="button button-quiet" onClick={() => loadStudents()}>Try again</button>
            </div>
          )}

          <div className="table-wrap">
            <table className="students-table">
              <thead><tr>
                <th>STUDENT</th><th>CONTACT</th><th>DATE OF BIRTH</th><th>GENDER</th><th>COURSE</th><th className="actions-heading">ACTIONS</th>
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="6"><div className="table-state"><span className="large-spinner" />Loading student records...</div></td></tr>
                ) : filteredStudents.length === 0 ? (
                  <tr><td colSpan="6"><div className="empty-state">
                    <span className="empty-icon"><Icon name="users" size={25} /></span>
                    <strong>{students.length === 0 ? 'No students registered yet' : 'No matching students'}</strong>
                    <span>{students.length === 0 ? 'Add your first student to get the directory started.' : 'Try another search term or change the gender filter.'}</span>
                    {students.length === 0 && <button className="button button-primary empty-add" onClick={openCreate}><Icon name="plus" size={17} /> Add first student</button>}
                  </div></td></tr>
                ) : filteredStudents.map((student) => (
                  <tr key={student.id}>
                    <td><div className="student-cell"><span className="student-avatar">{getInitials(student.full_name)}</span><div className="student-details"><strong>{student.full_name}</strong><small>Student ID #{student.id}</small></div></div></td>
                    <td><div className="contact-cell"><span>{student.email}</span><small>{student.phone_number}</small></div></td>
                    <td className="date-cell">{formatDate(student.date_of_birth)}</td>
                    <td><span className={`gender-pill gender-${String(student.gender || 'other').toLowerCase()}`}>{student.gender || '—'}</span></td>
                    <td><span className="course-cell">{student.course}</span></td>
                    <td><div className="row-actions">
                      <button className="icon-button edit-action" onClick={() => openEdit(student)} aria-label={`Edit ${student.full_name}`} title="Edit"><Icon name="edit" size={17} /></button>
                      <button className="icon-button delete-action" onClick={() => deleteStudent(student)} disabled={deletingId === student.id} aria-label={`Delete ${student.full_name}`} title="Delete"><Icon name="trash" size={17} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel-footer"><span>Showing {filteredStudents.length} of {students.length} students</span><span className="live-indicator"><i /> Live database records</span></div>
        </section>

        <footer className="page-footer"><span>CampusDesk · Student Registration</span><span>Built with React, PHP &amp; MySQL</span></footer>
      </main>

      {modalOpen && <StudentModal student={editingStudent} onClose={closeModal} onSave={saveStudent}
        saving={saving} fieldErrors={fieldErrors} apiError={apiError}
        onFieldChange={(name) => setFieldErrors((current) => {
          const next = { ...current };
          delete next[name];
          return next;
        })} />}
      {toast && <div className={`toast toast-${toastType}`} role={toastType === 'error' ? 'alert' : 'status'}>
        <span className="toast-check">{toastType === 'error' ? '!' : '✓'}</span>{toast}
      </div>}
    </div>
  );
}
