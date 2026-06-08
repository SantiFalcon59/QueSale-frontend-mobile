import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Platform,
  Dimensions,
  PanResponder,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, TYPOGRAPHY, RADIUS } from '../utils/constants';

const FALLBACK_CATEGORIES = ['Anime', 'K-Pop', 'Gaming', 'Tech', 'Cosplay', 'Musica', 'Gastronomia', 'Arte'];
const PRICE_OPTIONS = ['Todos', 'Gratis', 'Pago'];
const PRICE_MAX = 60000;
const PRICE_STEP = 1000;
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  categories?: string[];
  allTags?: string[];
}

export interface FilterState {
  categories: string[];
  price: string;
  date: string;
  priceMin: number;
  priceMax: number;
  tags: string[];
}

const toISODate = (date: Date) => date.toISOString().split('T')[0];

const buildCalendarDays = (month: Date) => {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const offset = first.getDay();
  const days: Array<Date | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= last.getDate(); day += 1) {
    days.push(new Date(month.getFullYear(), month.getMonth(), day));
  }
  return days;
};

const getQuickDates = () => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // This weekend (next Friday/Saturday/Sunday)
  const nextFriday = new Date(today);
  nextFriday.setDate(today.getDate() + ((5 - today.getDay() + 7) % 7));
  
  // Next week (7 days from now)
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);

  // End of month
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  return [
    { label: 'Hoy', date: toISODate(today) },
    { label: 'Mañana', date: toISODate(tomorrow) },
    { label: 'Finde', date: toISODate(nextFriday) },
    { label: 'Próx. Semana', date: toISODate(nextWeek) },
  ];
};

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.priceControl}>
      <Text style={styles.priceLabel}>{label}</Text>
      <View style={styles.stepper}>
        <TouchableOpacity style={styles.stepButton} onPress={() => onChange(Math.max(0, value - PRICE_STEP))}>
          <MaterialIcons name="remove" size={18} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.priceValue}>${value.toLocaleString('es-AR')}</Text>
        <TouchableOpacity style={styles.stepButton} onPress={() => onChange(Math.min(PRICE_MAX, value + PRICE_STEP))}>
          <MaterialIcons name="add" size={18} color={COLORS.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function RangeSlider({
  min,
  max,
  onMinChange,
  onMaxChange,
}: {
  min: number;
  max: number;
  onMinChange: (next: number) => void;
  onMaxChange: (next: number) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(1);
  const minStart = useRef(min);
  const maxStart = useRef(max);
  const minValue = useRef(min);
  const maxValue = useRef(max);
  const trackWidthValue = useRef(trackWidth);
  minValue.current = min;
  maxValue.current = max;
  trackWidthValue.current = trackWidth;

  const toStep = (value: number) =>
    Math.round(Math.max(0, Math.min(PRICE_MAX, value)) / PRICE_STEP) * PRICE_STEP;

  const minPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { minStart.current = minValue.current; },
    onPanResponderMove: (_, gesture) => {
      const next = toStep(minStart.current + (gesture.dx / trackWidthValue.current) * PRICE_MAX);
      onMinChange(Math.min(next, maxValue.current));
    },
  })).current;

  const maxPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { maxStart.current = maxValue.current; },
    onPanResponderMove: (_, gesture) => {
      const next = toStep(maxStart.current + (gesture.dx / trackWidthValue.current) * PRICE_MAX);
      onMaxChange(Math.max(next, minValue.current));
    },
  })).current;

  const minLeft = (min / PRICE_MAX) * 100;
  const maxLeft = (max / PRICE_MAX) * 100;

  return (
    <View style={styles.sliderWrap} onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}>
      <View style={styles.rangeTrack}>
        <View style={[styles.rangeFill, { left: `${minLeft}%`, right: `${100 - maxLeft}%` }]} />
      </View>
      <View style={[styles.sliderThumb, { left: `${minLeft}%` }]} {...minPan.panHandlers} />
      <View style={[styles.sliderThumb, { left: `${maxLeft}%` }]} {...maxPan.panHandlers} />
    </View>
  );
}

export default function FilterSheet({ visible, onClose, onApply, categories, allTags }: FilterSheetProps) {
  const insets = useSafeAreaInsets();
  const categoryList = categories && categories.length > 0 ? categories : FALLBACK_CATEGORIES;
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedPrice, setSelectedPrice] = useState('Todos');
  const [selectedDate, setSelectedDate] = useState('');
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(30000);

  const translateY = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 10,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 150 || gestureState.vy > 0.5) {
          Animated.timing(translateY, {
            toValue: SCREEN_HEIGHT,
            duration: 200,
            useNativeDriver: true,
          }).start(onClose);
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(0);
    }
  }, [visible]);

  const calendarDays = useMemo(() => buildCalendarDays(calendarMonth), [calendarMonth]);
  const monthLabel = calendarMonth.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  const quickDates = useMemo(() => getQuickDates(), []);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleApply = () => {
    onApply({
      categories: selectedCategories,
      price: selectedPrice,
      date: selectedDate,
      priceMin: Math.min(priceMin, priceMax),
      priceMax: Math.max(priceMin, priceMax),
      tags: selectedTags,
    });
    onClose();
  };

  const handleClear = () => {
    setSelectedCategories([]);
    setSelectedTags([]);
    setSelectedPrice('Todos');
    setSelectedDate('');
    setPriceMin(0);
    setPriceMax(30000);
  };

  const hasFilters = selectedCategories.length > 0 || selectedTags.length > 0 || selectedPrice !== 'Todos' || selectedDate !== '';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} onPress={onClose} activeOpacity={1} />
        <Animated.View 
          style={[
            styles.sheet, 
            { transform: [{ translateY }] },
            { paddingBottom: Math.max(insets.bottom, 24) }
          ]}
        >
          <View {...panResponder.panHandlers}>
            <View style={styles.sheetHandle} />
          </View>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Filtros</Text>
              {hasFilters && (
                <TouchableOpacity onPress={handleClear} activeOpacity={0.7}>
                  <Text style={styles.clearText}>Limpiar</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>CATEGORIAS</Text>
              <View style={styles.chipsWrap}>
                {categoryList.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.chip, selectedCategories.includes(cat) && styles.chipActive]}
                    onPress={() => toggleCategory(cat)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, selectedCategories.includes(cat) && styles.chipTextActive]}>
                      {cat.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {allTags && allTags.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>TAGS</Text>
                <View style={styles.chipsWrap}>
                  {allTags.map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={[styles.chip, selectedTags.includes(tag) && styles.chipActive]}
                      onPress={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                        )
                      }
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.chipText, selectedTags.includes(tag) && styles.chipTextActive]}>
                        #{tag.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>PRECIO</Text>
              <View style={styles.segmentedControl}>
                {PRICE_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.segment, selectedPrice === opt && styles.segmentActive]}
                    onPress={() => setSelectedPrice(opt)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.segmentText, selectedPrice === opt && styles.segmentTextActive]}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {selectedPrice === 'Pago' && (
                <View style={styles.priceRange}>
                  <PriceInput label="Minimo" value={priceMin} onChange={(value) => setPriceMin(Math.min(value, priceMax))} />
                  <PriceInput label="Maximo" value={priceMax} onChange={(value) => setPriceMax(Math.max(value, priceMin))} />
                  <RangeSlider
                    min={priceMin}
                    max={priceMax}
                    onMinChange={(value) => setPriceMin(Math.min(value, priceMax))}
                    onMaxChange={(value) => setPriceMax(Math.max(value, priceMin))}
                  />
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>FECHA</Text>
              <View style={styles.quickDatesRow}>
                {quickDates.map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    style={[styles.quickDateButton, selectedDate === item.date && styles.quickDateActive]}
                    onPress={() => setSelectedDate(selectedDate === item.date ? '' : item.date)}
                  >
                    <Text style={[styles.quickDateText, selectedDate === item.date && styles.quickDateTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={styles.calendarHeader}>
                <TouchableOpacity onPress={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}>
                  <MaterialIcons name="chevron-left" size={24} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.monthText}>{monthLabel}</Text>
                <TouchableOpacity onPress={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}>
                  <MaterialIcons name="chevron-right" size={24} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
              <View style={styles.weekRow}>
                {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((day, index) => (
                  <Text key={`${day}-${index}`} style={styles.weekDay}>{day}</Text>
                ))}
              </View>
              <View style={styles.calendarGrid}>
                {calendarDays.map((day, index) => {
                  const iso = day ? toISODate(day) : '';
                  const isSelected = iso === selectedDate;
                  return (
                    <TouchableOpacity
                      key={`${iso}-${index}`}
                      style={[styles.dayCell, isSelected && styles.dayCellActive]}
                      disabled={!day}
                      onPress={() => setSelectedDate(isSelected ? '' : iso)}
                    >
                      <Text style={[styles.dayText, isSelected && styles.dayTextActive]}>{day?.getDate() || ''}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.applyButton} onPress={handleApply} activeOpacity={0.8}>
              <Text style={styles.applyText}>Aplicar filtros</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: {
    backgroundColor: 'rgba(255,255,255,0.98)',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: SCREEN_HEIGHT * 0.86,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...Platform.select({ default: { elevation: 10 }, web: { boxShadow: '0 -12px 40px rgba(115, 46, 228, 0.12)' } }),
  },
  sheetHandle: {
    width: 48,
    height: 6,
    backgroundColor: COLORS.outlineVariant,
    borderRadius: RADIUS.full,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
    opacity: 0.4,
  },
  scroll: { paddingHorizontal: 24 },
  scrollContent: { paddingBottom: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 },
  headerTitle: { fontFamily: 'Sora_700', fontSize: TYPOGRAPHY['headline-md'].fontSize, color: COLORS.onSurface },
  clearText: { fontFamily: 'Sora_600', fontSize: 14, color: COLORS.primary },
  section: { paddingBottom: 24 },
  sectionLabel: { fontFamily: 'Sora_600', fontSize: 10, color: COLORS.outline, marginBottom: 12 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceContainerHigh },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontFamily: 'Sora_600', fontSize: 10, color: COLORS.onSurfaceVariant },
  chipTextActive: { color: COLORS.onPrimary },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceContainerLow,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    padding: 4,
  },
  segment: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  segmentActive: { backgroundColor: COLORS.surfaceContainerLowest },
  segmentText: { fontFamily: 'Sora_600', fontSize: 13, color: COLORS.onSurfaceVariant },
  segmentTextActive: { color: COLORS.primary },
  priceRange: { marginTop: 16, gap: 12 },
  priceControl: { gap: 6 },
  priceLabel: { fontFamily: 'Sora_600', fontSize: 12, color: COLORS.onSurfaceVariant },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceValue: { flex: 1, textAlign: 'center', fontFamily: 'Sora_700', fontSize: 16, color: COLORS.onSurface },
  sliderWrap: { height: 36, justifyContent: 'center', marginHorizontal: 10 },
  rangeTrack: { height: 6, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceContainerHigh, overflow: 'hidden' },
  rangeFill: { position: 'absolute', top: 0, bottom: 0, backgroundColor: COLORS.primary, borderRadius: RADIUS.full },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    marginLeft: -12,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceContainerLowest,
    borderWidth: 3,
    borderColor: COLORS.primary,
    elevation: 3,
  },
  quickDatesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  quickDateButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceContainerLow,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  quickDateActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  quickDateText: { fontFamily: 'Sora_600', fontSize: 12, color: COLORS.onSurfaceVariant },
  quickDateTextActive: { color: COLORS.onPrimary },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, marginTop: 8 },
  monthText: { fontFamily: 'Sora_700', fontSize: 15, color: COLORS.onSurface, textTransform: 'capitalize' },
  weekRow: { flexDirection: 'row', marginBottom: 4 },
  weekDay: { flex: 1, textAlign: 'center', fontFamily: 'Sora_600', fontSize: 11, color: COLORS.outline },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.full },
  dayCellActive: { backgroundColor: COLORS.primary },
  dayText: { fontFamily: 'Sora_600', fontSize: 13, color: COLORS.onSurfaceVariant },
  dayTextActive: { color: COLORS.onPrimary },
  actions: { paddingHorizontal: 24, paddingTop: 8 },
  applyButton: { backgroundColor: COLORS.primary, paddingVertical: 16, borderRadius: RADIUS.lg, alignItems: 'center' },
  applyText: { fontFamily: 'Sora_700', fontSize: 14, color: COLORS.onPrimary },
});
