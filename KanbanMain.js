import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { useTask } from './context/TaskContext';

// ─── Design Tokens ────────────────────────────────────────────────────────────

const COLOR = {
  bg: '#0f172a',
  card: '#1e293b',
  cardBorder: '#2d3f55',
  textPrimary: '#f8fafc',
  textSecondary: '#94a3b8',
  textMuted: '#475569',
  input: '#1e293b',
  inputBorder: '#334155',
  accentTodo: '#f43f5e',
  accentDoing: '#0ea5e9',
  accentDone: '#10b981',
  deleteBtn: '#ef4444',
  deleteBtnBg: 'rgba(239,68,68,0.12)',
  addBtn: '#6366f1',
  addBtnPressed: '#4f46e5',
  columnBg: '#131f35',
  emptyText: '#334155',
};

// ─── Column Config ────────────────────────────────────────────────────────────

const COLUMNS = [
  {
    key: 'Todo',
    label: 'Todo',
    accent: COLOR.accentTodo,
    actionLabel: 'Mulai →',
    actionColor: COLOR.accentTodo,
    emoji: '📋',
  },
  {
    key: 'Doing',
    label: 'Doing',
    accent: COLOR.accentDoing,
    actionLabel: 'Selesai ✓',
    actionColor: COLOR.accentDoing,
    emoji: '⚡',
  },
  {
    key: 'Done',
    label: 'Done',
    accent: COLOR.accentDone,
    actionLabel: null,
    actionColor: COLOR.accentDone,
    emoji: '✅',
  },
];

// ─── TaskCard Component ───────────────────────────────────────────────────────

function TaskCard({ task, accent, actionLabel, onAdvance, onDelete }) {
  const [pressedAction, setPressedAction] = useState(false);
  const [pressedDelete, setPressedDelete] = useState(false);

  const handleDelete = () => {
    Alert.alert(
      'Hapus Tugas',
      'Apakah Anda yakin ingin menghapus tugas ini?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Hapus', style: 'destructive', onPress: () => onDelete(task.id) },
      ],
    );
  };

  return (
    <View style={[styles.card, { borderLeftColor: accent }]}>
      {/* Title */}
      <Text style={styles.cardTitle} numberOfLines={3}>
        {task.title}
      </Text>

      {/* Actions row */}
      <View style={styles.cardActions}>
        {/* Advance button (hidden for Done column) */}
        {actionLabel ? (
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: `${accent}22`, borderColor: `${accent}55` },
              pressedAction && { opacity: 0.7 },
            ]}
            onPressIn={() => setPressedAction(true)}
            onPressOut={() => setPressedAction(false)}
            onPress={() => onAdvance(task.id)}
            activeOpacity={0.75}
          >
            <Text style={[styles.actionBtnText, { color: accent }]}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : (
          /* Spacer when no action */
          <View style={styles.actionBtnSpacer} />
        )}

        {/* Delete button */}
        <TouchableOpacity
          style={[styles.deleteBtn, pressedDelete && { opacity: 0.7 }]}
          onPressIn={() => setPressedDelete(true)}
          onPressOut={() => setPressedDelete(false)}
          onPress={handleDelete}
          activeOpacity={0.75}
        >
          <Text style={styles.deleteBtnIcon}>🗑</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── KanbanColumn Component ───────────────────────────────────────────────────

function KanbanColumn({ config, tasks, onAdvance, onDelete }) {
  const { label, accent, actionLabel, emoji } = config;

  return (
    <View style={styles.column}>
      {/* Column header */}
      <View style={styles.columnHeader}>
        <View style={[styles.accentDot, { backgroundColor: accent }]} />
        <Text style={styles.columnEmoji}>{emoji}</Text>
        <Text style={styles.columnTitle}>{label}</Text>
        <View style={[styles.countBadge, { backgroundColor: `${accent}22`, borderColor: `${accent}44` }]}>
          <Text style={[styles.countText, { color: accent }]}>{tasks.length}</Text>
        </View>
      </View>

      {/* Cards */}
      <ScrollView
        style={styles.columnScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.columnScrollContent}
      >
        {tasks.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>○</Text>
            <Text style={styles.emptyText}>Tidak ada tugas</Text>
          </View>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              accent={accent}
              actionLabel={actionLabel}
              onAdvance={onAdvance}
              onDelete={onDelete}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

// ─── KanbanMain ──────────────────────────────────────────────────────────────

export default function KanbanMain() {
  const { tasksByCategory, isLoaded, addTask, advanceTask, deleteTask } = useTask();
  const [inputText, setInputText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAddTask = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      Alert.alert(
        'Input Tidak Valid',
        'Judul tugas tidak boleh kosong. Silakan masukkan nama tugas terlebih dahulu.',
        [{ text: 'OK', style: 'default' }],
      );
      return;
    }
    addTask(trimmed);
    setInputText('');
    setIsAdding(false);
  };

  const totalTasks =
    tasksByCategory.Todo.length +
    tasksByCategory.Doing.length +
    tasksByCategory.Done.length;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLOR.bg} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>TaskFlow</Text>
            <Text style={styles.appSubtitle}>
              {isLoaded ? `${totalTasks} tugas aktif` : 'Memuat...'}
            </Text>
          </View>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>Kanban</Text>
          </View>
        </View>

        {/* ── Input Form ── */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Tambah tugas baru..."
            placeholderTextColor={COLOR.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onFocus={() => setIsAdding(true)}
            onBlur={() => !inputText && setIsAdding(false)}
            onSubmitEditing={handleAddTask}
            returnKeyType="done"
            selectionColor={COLOR.accentDoing}
            maxLength={120}
          />
          <TouchableOpacity
            style={[
              styles.addButton,
              !inputText.trim() && styles.addButtonDisabled,
            ]}
            onPress={handleAddTask}
            disabled={!inputText.trim()}
            activeOpacity={0.8}
          >
            <Text style={styles.addButtonText}>＋</Text>
          </TouchableOpacity>
        </View>

        {isAdding && inputText.trim().length > 0 && (
          <Text style={styles.inputHint}>
            Tekan "＋" atau Enter untuk menambah ke kolom Todo
          </Text>
        )}

        {/* ── Divider ── */}
        <View style={styles.divider} />

        {/* ── Kanban Board (horizontal scroll) ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.boardContent}
          style={styles.board}
          decelerationRate="fast"
          snapToInterval={300 + 12} // column width + gap
          snapToAlignment="start"
        >
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.key}
              config={col}
              tasks={tasksByCategory[col.key]}
              onAdvance={advanceTask}
              onDelete={deleteTask}
            />
          ))}
        </ScrollView>

        {/* ── Legend bar ── */}
        <View style={styles.legendBar}>
          {COLUMNS.map((col) => (
            <View key={col.key} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: col.accent }]} />
              <Text style={styles.legendLabel}>{col.label}</Text>
              <Text style={[styles.legendCount, { color: col.accent }]}>
                {tasksByCategory[col.key].length}
              </Text>
            </View>
          ))}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: COLOR.bg,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? 48 : 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: COLOR.textPrimary,
    letterSpacing: -0.5,
  },
  appSubtitle: {
    fontSize: 13,
    color: COLOR.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  headerBadge: {
    backgroundColor: 'rgba(99,102,241,0.18)',
    borderColor: 'rgba(99,102,241,0.35)',
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  headerBadgeText: {
    color: '#818cf8',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // ── Input ──
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 6,
    backgroundColor: COLOR.input,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLOR.inputBorder,
    overflow: 'hidden',
  },
  textInput: {
    flex: 1,
    color: COLOR.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    minHeight: 52,
  },
  addButton: {
    backgroundColor: COLOR.addBtn,
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    backgroundColor: COLOR.textMuted,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 26,
  },
  inputHint: {
    color: COLOR.textMuted,
    fontSize: 11,
    marginHorizontal: 20,
    marginBottom: 4,
    fontStyle: 'italic',
  },

  // ── Divider ──
  divider: {
    height: 1,
    backgroundColor: '#1e293b',
    marginHorizontal: 16,
    marginVertical: 10,
  },

  // ── Board ──
  board: {
    flex: 1,
  },
  boardContent: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 12,
    alignItems: 'flex-start',
  },

  // ── Column ──
  column: {
    width: 300,
    backgroundColor: COLOR.columnBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1e293b',
    overflow: 'hidden',
    maxHeight: '100%',
  },
  columnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  accentDot: {
    width: 4,
    height: 20,
    borderRadius: 2,
  },
  columnEmoji: {
    fontSize: 16,
  },
  columnTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLOR.textPrimary,
    letterSpacing: 0.3,
  },
  countBadge: {
    borderWidth: 1,
    borderRadius: 10,
    minWidth: 26,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: {
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 14,
  },
  columnScroll: {
    flexGrow: 0,
  },
  columnScrollContent: {
    padding: 10,
    gap: 10,
    flexGrow: 1,
  },

  // ── Empty State ──
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 28,
    color: COLOR.emptyText,
  },
  emptyText: {
    color: COLOR.emptyText,
    fontSize: 13,
    fontWeight: '500',
  },

  // ── Card ──
  card: {
    backgroundColor: COLOR.card,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderWidth: 1,
    borderColor: COLOR.cardBorder,
    gap: 12,
  },
  cardTitle: {
    color: COLOR.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  actionBtnSpacer: {
    flex: 1,
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLOR.deleteBtnBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnIcon: {
    fontSize: 15,
  },

  // ── Legend ──
  legendBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    backgroundColor: COLOR.bg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    color: COLOR.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  legendCount: {
    fontSize: 12,
    fontWeight: '800',
  },
});
