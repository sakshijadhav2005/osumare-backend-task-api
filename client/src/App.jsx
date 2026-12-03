import { useEffect, useState } from 'react';
import AuthForm from './components/AuthForm';
import TaskForm from './components/TaskForm';
import TaskItem from './components/TaskItem';
import ThemeToggle from './components/ThemeToggle';
import { getTasks, createTask, updateTask, deleteTask } from './api';

const PAGE_SIZE = 5;

const SORT_OPTIONS = {
  newest: { sort: 'createdAt', order: 'desc', label: 'Newest first' },
  oldest: { sort: 'createdAt', order: 'asc', label: 'Oldest first' },
  updated: { sort: 'updatedAt', order: 'desc', label: 'Recently updated' },
  titleAsc: { sort: 'title', order: 'asc', label: 'Title A–Z' },
  titleDesc: { sort: 'title', order: 'desc', label: 'Title Z–A' },
};

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem('session'));
  } catch {
    return null;
  }
}

function App() {
  const [session, setSession] = useState(loadSession);
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    if (!session) {
      setTasks([]);
      setPagination(null);
      return;
    }

    async function load() {
      setLoading(true);
      try {
        const { sort, order } = SORT_OPTIONS[sortBy];
        const result = await getTasks(
          { page, limit: PAGE_SIZE, status, search, sort, order },
          session.token,
        );
        if (cancelled) {
          return;
        }
        if (result.data.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        setTasks(result.data);
        setPagination(result.pagination);
      } catch (err) {
        if (!cancelled) {
          if (err.status === 401) {
            handleLogout('Your session has expired. Please log in again.');
          } else {
            setMessage(`Could not load tasks: ${err.message}`);
          }
        }
      }
      if (!cancelled) {
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [session, page, status, search, sortBy, reloadCount]);

  function reload() {
    setReloadCount(reloadCount + 1);
  }

  function resetView() {
    setPage(1);
    setStatus('all');
    setSortBy('newest');
    setSearch('');
    setSearchInput('');
  }

  function handleLogin(newSession) {
    localStorage.setItem('session', JSON.stringify(newSession));
    resetView();
    setSession(newSession);
    setMessage(`Welcome, ${newSession.user.username}!`);
  }

  function handleLogout(reason) {
    localStorage.removeItem('session');
    resetView();
    setSession(null);
    setMessage(reason || 'You have logged out.');
  }

  function handleActionError(err) {
    if (err.status === 401) {
      handleLogout('Your session has expired. Please log in again.');
    } else {
      setMessage(err.message);
    }
  }

  async function handleCreate(task) {
    try {
      await createTask(task, session.token);
    } catch (err) {
      if (err.status === 401) {
        handleActionError(err);
        return;
      }
      throw err;
    }
    setMessage(`Task "${task.title}" added.`);
    setPage(1);
    reload();
  }

  async function handleUpdate(task, changes) {
    try {
      await updateTask(task.id, changes, session.token);
    } catch (err) {
      if (err.status === 400) {
        throw err;
      }
      handleActionError(err);
      return;
    }
    setMessage(`Task "${changes.title}" updated.`);
    reload();
  }

  async function handleDelete(task) {
    try {
      await deleteTask(task.id, session.token);
    } catch (err) {
      handleActionError(err);
      return;
    }
    setMessage(`Task "${task.title}" deleted.`);
    reload();
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleStatusChange(event) {
    setPage(1);
    setStatus(event.target.value);
  }

  function handleSortChange(event) {
    setPage(1);
    setSortBy(event.target.value);
  }

  function canModify(task) {
    if (!session) {
      return false;
    }
    return task.ownerId === session.user.id || session.user.role === 'admin';
  }

  return (
    <div className="page">
      <header className="top-bar">
        <h1>Task Manager</h1>
        <div className="user">
          {session && (
            <>
              <span>
                Logged in as <strong>{session.user.username}</strong>
                {session.user.role === 'admin' && ' (admin)'}
              </span>
              <button type="button" className="button small" onClick={() => handleLogout()}>
                Log out
              </button>
            </>
          )}
          <ThemeToggle />
        </div>
      </header>

      <main>
        <p className="message" role="status">
          {message}
        </p>

        {!session && <AuthForm onLogin={handleLogin} />}

        {session && (
          <>
            <section className="card" aria-labelledby="add-title">
              <h2 id="add-title">Add a task</h2>
              <TaskForm
                id="new"
                initialTask={{ title: '', description: '' }}
                submitLabel="Add task"
                onSubmit={handleCreate}
              />
            </section>

            <section className="card" aria-labelledby="list-title">
              <h2 id="list-title">Tasks</h2>

              <div className="toolbar">
                <form className="search" onSubmit={handleSearch} role="search">
                  <label htmlFor="search" className="visually-hidden">
                    Search tasks
                  </label>
                  <input
                    id="search"
                    type="search"
                    placeholder="Search title or description"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                  />
                  <button type="submit" className="button">
                    Search
                  </button>
                </form>

                <label htmlFor="status" className="visually-hidden">
                  Show
                </label>
                <select id="status" value={status} onChange={handleStatusChange}>
                  <option value="all">All tasks</option>
                  <option value="active">Not done</option>
                  <option value="completed">Done</option>
                </select>

                <label htmlFor="sort" className="visually-hidden">
                  Sort by
                </label>
                <select id="sort" value={sortBy} onChange={handleSortChange}>
                  {Object.entries(SORT_OPTIONS).map(([value, option]) => (
                    <option key={value} value={value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {loading && <p className="muted">Loading tasks…</p>}

              {!loading && tasks.length === 0 && (
                <p className="muted">No tasks found. Add one above.</p>
              )}

              {!loading && tasks.length > 0 && (
                <ul className="task-list">
                  {tasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      canModify={canModify(task)}
                      onUpdate={handleUpdate}
                      onDelete={handleDelete}
                    />
                  ))}
                </ul>
              )}

              {pagination && pagination.totalPages > 1 && (
                <nav className="pager" aria-label="Task pages">
                  <button
                    type="button"
                    className="button small"
                    disabled={!pagination.hasPrevPage}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems}{' '}
                    tasks)
                  </span>
                  <button
                    type="button"
                    className="button small"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </nav>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
