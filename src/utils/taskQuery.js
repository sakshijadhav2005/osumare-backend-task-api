function filterTasks(tasks, { completed, search }) {
  let result = tasks;

  if (completed !== undefined) {
    result = result.filter((task) => task.completed === completed);
  }

  if (search) {
    const term = search.toLowerCase();
    result = result.filter(
      (task) =>
        task.title.toLowerCase().includes(term) ||
        task.description.toLowerCase().includes(term)
    );
  }

  return result;
}

function compareTasks(a, b, sortBy) {
  if (sortBy === 'id') {
    return a.id - b.id;
  }
  if (sortBy === 'title') {
    return a.title.toLowerCase().localeCompare(b.title.toLowerCase());
  }
  return a[sortBy].localeCompare(b[sortBy]);
}

function sortTasks(tasks, sortBy, order) {
  const sorted = [...tasks].sort((a, b) => {
    const result = compareTasks(a, b, sortBy);
    return result !== 0 ? result : a.id - b.id;
  });

  if (order === 'desc') {
    sorted.reverse();
  }
  return sorted;
}

function paginate(tasks, page, limit) {
  const totalItems = tasks.length;
  const totalPages = Math.ceil(totalItems / limit);
  const start = (page - 1) * limit;
  const end = start + limit;

  return {
    data: tasks.slice(start, end),
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

module.exports = { filterTasks, sortTasks, paginate };
