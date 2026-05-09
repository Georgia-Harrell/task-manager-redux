import { useState, useMemo, useEffect, lazy, Suspense, useCallback, memo, useRef } from 'react';
import { useDispatch, useSelector } from "react-redux";
import { List } from 'react-window';
import { 
  addTask, 
  toggleCompleted,
  updateTask, 
  deleteTask, 
  setFilter, 
  setSearch,
  selectTask,
  clearSelectedTask,
  loadTasks,
  saveTasks, 
} from "./features/tasks/tasksSlice";
import { debounce } from './utils/debounce';
import styles from './styles/Todo.module.css';

/*
  Task Manager "Controller" UI
  - Connects the UI to Redux state/actions
  - Debounces search & persistence
  - Uses react-window virtualization & lazy-loaded TaskDetailsPanel
*/
const TaskDetailsPanel = lazy(() => import("./components/TaskDetailsPanel"));

function App() {
  // Local "Add Task" form state
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [autoEditDetails, setAutoEditDetails] = useState(false);

  // Track viewport height so the virtualized list can size itself responsively
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
  
  // Scroll target for the details panel when a task is selected
  const detailsRef = useRef(null);

  // Redux state used by this UI
  const tasks = useSelector((state) => state.tasks.items);
  const filter = useSelector((state) => state.tasks.filter);
  const search = useSelector((state) => state.tasks.search);
  const selectedTaskId = useSelector((state) => state.tasks.selectedTaskId);
  const loadStatus = useSelector((state) => state.tasks.loadStatus);

  // Controlled input value (debounced into Redux)
  const [searchDraft, setSearchDraft] = useState(search);
  const dispatch = useDispatch();

  // Load persisted tasks on first mount
  useEffect(() => {
    dispatch(loadTasks());
  }, [dispatch]);

  // If Redux search changes, keep the input in sync
  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  // Debounced persistence (avoid saving on every tiny change)
  const debouncedSaveTasks = useMemo(
    () => debounce((tasksToPersist) => dispatch(saveTasks(tasksToPersist)), 350),
    [dispatch]
  );

  // Only save after the initial load succeeds (prevents overwriting storage too early)
  useEffect(() => {
    if (loadStatus !== "succeeded") return;
    debouncedSaveTasks(tasks);
  }, [tasks, debouncedSaveTasks, loadStatus]);


  // Debounced search dispatch (reduces Redux churn while typing)
  const debouncedSetSearch = useMemo(() => 
    debounce((value) => dispatch(setSearch(value)), 350),
  [dispatch]
  );

  useEffect(() => {
    debouncedSetSearch(searchDraft);
  }, [searchDraft, debouncedSetSearch]);


  // Apply filter & search for the list view
  const visibleTasks = useMemo(() => {
    const query = (search || "").trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesFilter =
        filter === "all"
        ? true
        : filter === "completed"
        ? task.completed
        : !task.completed;

        const matchesSearch =
          query.length === 0 ? true : task.title.toLowerCase().includes(query);

        return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  // Lookup the selected task for the details panel
  const selectedTask = useMemo(() => {
    if (!selectedTaskId) return null;

    return tasks.find((task) => task.id === selectedTaskId) ?? null;
  }, [tasks, selectedTaskId]);

  const handleSelectTask = useCallback(
    (id) => dispatch(selectTask(id)),
    [dispatch]
  );

  // When a task is selected, scroll details into view (after paint)
  useEffect(() => {
    if (!selectedTaskId) return;

    // Wait for TaskDetailsPanel to mount (lazy/Suspense) then scroll
    const id = setTimeout(() => {
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);

    return () => clearTimeout(id);
  }, [selectedTask]);

  // Track viewport height for responsive list sizing
  useEffect(() => {
    const handleResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Compute react-window list height (clamped & avoids excess empty space)
  const listHeight = useMemo(() => {
    const rowHeight = 64;

    const min = 240;
    const max = 520;

    const preferred = Math.floor(viewportHeight * 0.45);
    const clampedPreferred = Math.min(max, Math.max(min, preferred));

    const contentHeight = Math.min(visibleTasks.length * rowHeight + 8, clampedPreferred);

    return Math.max(min, contentHeight);
  }, [viewportHeight, visibleTasks.length]);

  const handleToggleCompleted = useCallback(
    (id) => dispatch(toggleCompleted(id)),
    [dispatch]
  );

  const handleDeleteTask = useCallback(
    (id) => dispatch(deleteTask(id)),
    [dispatch]
  );

  // Add a task (title required; due date/description optional)
  const handleAdd = () => {
    if (!title.trim()) return;

    dispatch(
      addTask({ 
        title: title.trim(), 
        dueDate: dueDate || null,
        description: description.trim(), 
      })
    );

    // Clear form inputs after successful add
    setTitle("");
    setDueDate("");
    setDescription("");
  };
  
  /*
    TaskRow - react-window row renderer:
    - `style` MUST be applied to the outer row element (virtual positioning)
      (it controls absolute positioning for virtualization).
    - memo() prevents unnecessary re-renders when the row's props have not changed.
    - stopPropagation on checkbox/buttons so clicking them does not also "select" the row.
  */
  const TaskRow = memo(function TaskRow({ 
    index, 
    style,
    visibleTasks,
    selectedTaskId,
    onSelectTask,
    onToggleCompleted,
    onDeleteTask,
    styles,
  }) {
    const task = visibleTasks[index];
    if (!task) return <div style={style} />;

    return (
      <div
        style={style}
        className={
          task.id === selectedTaskId
            ? `${styles.todoListContainer} ${styles.todoListContainerSelected}`
            : styles.todoListContainer 
        }
        onClick={() => onSelectTask(task.id)}
        role='button'
        tabIndex={0}
        onKeyDown={(event) => event.key === "Enter" && onSelectTask(task.id)}
        aria-label={`Open details for ${task.title}`}
        title={task.title}
      >
        <input
          className={styles.completeCheckbox}
          type='checkbox'
          checked={task.completed}
          onChange={(event) => {
            event.stopPropagation();
            onToggleCompleted(task.id);
          }}
          onClick={(event) => event.stopPropagation()}
          aria-label={`Mark "${task.title}" as ${
            task.completed ? "not completed" : "completed"
          }`}
        />

        <span className={task.completed ? styles.taskTitleCompleted : styles.taskTitle}>
          {task.title}
        </span>

        <span className={styles.dueDate}>
          {task.dueDate ?? "No due date"}
        </span>

        <button
          className={styles.editTaskButton}
          type='button'
          onClick={(event) => {
            event.stopPropagation();
            setAutoEditDetails(true);
            onSelectTask(task.id);
          }}
          aria-label={`Edit ${task.title}`}
          title='Edit'
        >
          ✎
        </button>

        <button
          className={styles.deleteTaskButton}
          onClick={(event) => {
            event.stopPropagation();
            onDeleteTask(task.id);
          }}
          type='button'
          title='Delete'
        >
          Delete
        </button>
      </div>
    );
  });

  return (
    <div className={styles.pageContent}>
      <div className={styles.contentColumn}>
        <header>
          <h1>Task Manager</h1>
        </header>

        {/* Toolbar: filter buttons & debounced search input */}
        <div className={styles.toolbar}>
          <div 
            className={styles.filterGroup} 
            role='group' 
            aria-label='Filter tasks'
          >
            <button
              className={filter === "all" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => dispatch(setFilter("all"))}
              type="button"
              title='Filter All Tasks'
            >
              All
            </button>

            <button
              className={filter === "pending" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => dispatch(setFilter("pending"))}
              type='button'
              title='Filter Pending Tasks'
            >
              Pending
            </button>

            <button
              className={filter === "completed" ? styles.filterButtonActive : styles.filterButton}
              onClick={() => dispatch(setFilter("completed"))}
              type='button'
              title='Filter Completed Tasks'
            >
              Completed
            </button>
          </div>

          <input
            className={styles.searchInput}
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder='Search tasks...'
            aria-label='Search tasks by title'
          />
        </div>

        <div className={styles.addNewTaskContainer}>
          <input
            className={styles.addTaskInput}
            value={title}
            placeholder='Task name'
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleAdd()}
          />

          <input 
            type='date'
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />

          <button 
            className={styles.addTaskButton}
            type='button' 
            onClick={handleAdd}
            title='Add'
          >
            Add
          </button>
        </div>

        <div className={styles.addDescriptionContainer}>
          <textarea
            className={styles.addDescriptionTextarea}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder='Description (optional)'
            aria-label='Task description'
            rows={3}
          />
        </div>

        <div
          className={styles.statusArea}
          role='status'
          aria-live='polite'
          aria-atomic="true"
        >
          {tasks.length > 0 ? (
            <p className={styles.hintText}>
              Tip: Click a task row (or the ✎) to view/edit details.
            </p>
          ) : null}

          {visibleTasks.length === 0 ? (
            <p className={styles.emptyList}>No tasks yet</p>
          ) : null}
        </div>        

        {/* Virtualized list of tasks (only renders when there are tasks to show) */}
        {visibleTasks.length > 0 ? (
          <div className={styles.virtualListContainer}>
              <List
                rowComponent={TaskRow}
                rowCount={visibleTasks.length}
                rowHeight={64}
                rowProps={{
                  visibleTasks,
                  selectedTaskId,
                  onSelectTask: handleSelectTask,
                  onToggleCompleted: handleToggleCompleted,
                  onDeleteTask: handleDeleteTask,
                  styles,
                }}
                style={{ height: listHeight, width: "100%" }}
                overscanCount={4}
              />
            </div>
        ) : null}

        {/* Details panel (lazy-loaded) appears when a task is selected */}
        {selectedTaskId ? (
          <Suspense fallback={<p className={styles.loadingText}>Loading details...</p>}>
            <div ref={detailsRef}>
              <TaskDetailsPanel
                task={selectedTask}
                onClose={() => dispatch(clearSelectedTask())}
                onSave={(updatedTask) => dispatch(updateTask(updatedTask))}
                autoEdit={autoEditDetails}
                onAutoEditConsumed={() => setAutoEditDetails(false)}
              />
            </div>
          </Suspense>
        ) : null}

        <footer className={styles.footer}>Created by Georgia Harrell</footer>
      </div>
    </div>
  );
}

export default App
