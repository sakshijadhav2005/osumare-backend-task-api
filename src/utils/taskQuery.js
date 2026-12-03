// Helpers for GET /tasks: filter -> sort -> paginate.
// Order matters: we filter first so sorting works on fewer items,
// and paginate last so page numbers refer to the filtered, sorted list.

// Keep tasks that match the completed flag and/or the search text.
// O(n) - one pass over all tasks.
function filterTasks(tasks, { completed, search }) {
  const term = search ? search.toLowerCase() : null;

  return tasks.filter((task) => {
    if (completed !== undefined && task.completed !== completed) return false;
    if (term) {
      const inTitle = task.title.toLowerCase().includes(term);
      const inDescription = task.description.toLowerCase().includes(term);
      if (!inTitle && !inDescription) return false;
    }
    return true;
  });
}

// Sort by one field. O(m log m) where m = number of tasks after filtering.
// Returns a new array so the stored order is never changed.
function sortTasks(tasks, sortBy, order) {
  const direction = order === 'desc' ? -1 : 1;

  return [...tasks].sort((a, b) => {
    let result;
    if (sortBy === 'title') {
      // localeCompare: alphabetical, ignoring upper/lower case
      result = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    } else if (sortBy === 'id') {
      result = a.id - b.id;
    } else {
      // createdAt / updatedAt are ISO strings, which sort correctly as text
      result = a[sortBy].localeCompare(b[sortBy]);
    }
    // Equal values: fall back to id so the order is always predictable
    if (result === 0) result = a.id - b.id;
    return result * direction;
  });
}

// Cut out one page. slice() only copies the items on that page.
function paginate(tasks, page, limit) {
  const totalItems = tasks.length;
  const totalPages = Math.ceil(totalItems / limit);
  const start = (page - 1) * limit;

  return {
    data: tasks.slice(start, start + limit),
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
