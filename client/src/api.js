async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong');
    error.status = response.status;
    error.details = data.details || [];
    throw error;
  }

  return data;
}

export function register(username, password) {
  return request('/auth/register', { method: 'POST', body: { username, password } });
}

export function login(username, password) {
  return request('/auth/login', { method: 'POST', body: { username, password } });
}

export function getTasks({ page, limit, status, search, sort, order }, token) {
  const params = new URLSearchParams({ page, limit, sort, order });
  if (status === 'active') {
    params.set('completed', 'false');
  }
  if (status === 'completed') {
    params.set('completed', 'true');
  }
  if (search) {
    params.set('search', search);
  }
  return request(`/tasks?${params}`, { token });
}

export function createTask(task, token) {
  return request('/tasks', { method: 'POST', body: task, token });
}

export function updateTask(id, task, token) {
  return request(`/tasks/${id}`, { method: 'PUT', body: task, token });
}

export function deleteTask(id, token) {
  return request(`/tasks/${id}`, { method: 'DELETE', token });
}
