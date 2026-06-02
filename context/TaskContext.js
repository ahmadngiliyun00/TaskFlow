import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Constants ───────────────────────────────────────────────────────────────

const STORAGE_KEY = '@taskflow_tasks';

/** Valid category values and their transition order. */
const CATEGORIES = /** @type {const} */ (['Todo', 'Doing', 'Done']);

// ─── Action Types ────────────────────────────────────────────────────────────

const ActionTypes = {
  SET_TASKS: 'SET_TASKS',
  ADD_TASK: 'ADD_TASK',
  MOVE_TASK: 'MOVE_TASK',
  DELETE_TASK: 'DELETE_TASK',
};

// ─── Reducer ─────────────────────────────────────────────────────────────────

/**
 * @typedef {{ id: string; title: string; category: 'Todo' | 'Doing' | 'Done' }} Task
 * @typedef {{ tasks: Task[]; isLoaded: boolean }} State
 */

/** @type {State} */
const initialState = {
  tasks: [],
  isLoaded: false,
};

/**
 * Pure reducer that handles all task mutations.
 * @param {State} state
 * @param {{ type: string; payload?: any }} action
 * @returns {State}
 */
function taskReducer(state, action) {
  switch (action.type) {
    case ActionTypes.SET_TASKS:
      return { ...state, tasks: action.payload, isLoaded: true };

    case ActionTypes.ADD_TASK:
      return { ...state, tasks: [...state.tasks, action.payload] };

    case ActionTypes.MOVE_TASK: {
      const { id, newCategory } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === id ? { ...task, category: newCategory } : task,
        ),
      };
    }

    case ActionTypes.DELETE_TASK:
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== action.payload),
      };

    default:
      return state;
  }
}

// ─── Persistence Helpers ─────────────────────────────────────────────────────

/**
 * Persist the full task list to AsyncStorage.
 * Silently logs errors – the app continues to work with in-memory state.
 * @param {Task[]} tasks
 */
async function persistTasks(tasks) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('[TaskContext] Failed to persist tasks:', error);
  }
}

/**
 * Load tasks from AsyncStorage.
 * Returns an empty array when no data is found or on error.
 * @returns {Promise<Task[]>}
 */
async function loadTasks() {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    if (json !== null) {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (error) {
    console.error('[TaskContext] Failed to load tasks:', error);
  }
  return [];
}

// ─── Context ─────────────────────────────────────────────────────────────────

const TaskContext = createContext(/** @type {any} */ (undefined));

// ─── Provider ────────────────────────────────────────────────────────────────

/**
 * Wraps the app tree and provides task state + actions via context.
 *
 * Usage:
 * ```jsx
 * <TaskProvider>
 *   <App />
 * </TaskProvider>
 * ```
 */
export function TaskProvider({ children }) {
  const [state, dispatch] = useReducer(taskReducer, initialState);

  // ── Load from storage on mount ──────────────────────────────────────────

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const stored = await loadTasks();
      if (!cancelled) {
        dispatch({ type: ActionTypes.SET_TASKS, payload: stored });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Auto-persist whenever tasks change (skip initial empty state) ───────

  useEffect(() => {
    if (state.isLoaded) {
      persistTasks(state.tasks);
    }
  }, [state.tasks, state.isLoaded]);

  // ── Actions ─────────────────────────────────────────────────────────────

  /**
   * Add a new task. Category is always 'Todo'.
   * @param {string} title - The task title / description.
   */
  const addTask = useCallback((title) => {
    /** @type {Task} */
    const newTask = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      title,
      category: 'Todo',
    };
    dispatch({ type: ActionTypes.ADD_TASK, payload: newTask });
  }, []);

  /**
   * Move a task to a specific category.
   * Only allows valid categories.
   * @param {string} id
   * @param {'Todo' | 'Doing' | 'Done'} newCategory
   */
  const moveTask = useCallback((id, newCategory) => {
    if (!CATEGORIES.includes(newCategory)) {
      console.warn(`[TaskContext] Invalid category: "${newCategory}"`);
      return;
    }
    dispatch({ type: ActionTypes.MOVE_TASK, payload: { id, newCategory } });
  }, []);

  /**
   * Convenience: advance a task one step forward in the Kanban board.
   *   Todo → Doing → Done
   * No-op if the task is already Done or not found.
   * @param {string} id
   */
  const advanceTask = useCallback(
    (id) => {
      const task = state.tasks.find((t) => t.id === id);
      if (!task) return;

      const currentIndex = CATEGORIES.indexOf(task.category);
      if (currentIndex < 0 || currentIndex >= CATEGORIES.length - 1) return;

      const nextCategory = CATEGORIES[currentIndex + 1];
      dispatch({ type: ActionTypes.MOVE_TASK, payload: { id, newCategory: nextCategory } });
    },
    [state.tasks],
  );

  /**
   * Delete a task by id.
   * @param {string} id
   */
  const deleteTask = useCallback((id) => {
    dispatch({ type: ActionTypes.DELETE_TASK, payload: id });
  }, []);

  // ── Derived data ────────────────────────────────────────────────────────

  /** Tasks grouped by category for easy consumption by Kanban columns. */
  const tasksByCategory = useMemo(
    () => ({
      Todo: state.tasks.filter((t) => t.category === 'Todo'),
      Doing: state.tasks.filter((t) => t.category === 'Doing'),
      Done: state.tasks.filter((t) => t.category === 'Done'),
    }),
    [state.tasks],
  );

  // ── Context value (stable reference) ────────────────────────────────────

  const value = useMemo(
    () => ({
      tasks: state.tasks,
      tasksByCategory,
      isLoaded: state.isLoaded,
      addTask,
      moveTask,
      advanceTask,
      deleteTask,
    }),
    [state.tasks, state.isLoaded, tasksByCategory, addTask, moveTask, advanceTask, deleteTask],
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

/**
 * Custom hook to consume the TaskContext.
 * Must be called inside a `<TaskProvider>`.
 *
 * @returns {{
 *   tasks: Task[];
 *   tasksByCategory: { Todo: Task[]; Doing: Task[]; Done: Task[] };
 *   isLoaded: boolean;
 *   addTask: (title: string) => void;
 *   moveTask: (id: string, newCategory: 'Todo' | 'Doing' | 'Done') => void;
 *   advanceTask: (id: string) => void;
 *   deleteTask: (id: string) => void;
 * }}
 */
export function useTask() {
  const context = useContext(TaskContext);
  if (context === undefined) {
    throw new Error('useTask must be used within a <TaskProvider>');
  }
  return context;
}

export default TaskContext;
