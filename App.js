import React from 'react';
import { TaskProvider } from './context/TaskContext';
import KanbanMain from './KanbanMain'; // UI Utama yang akan kita buat selanjutnya

export default function App() {
  return (
    <TaskProvider>
      <KanbanMain />
    </TaskProvider>
  );
}
