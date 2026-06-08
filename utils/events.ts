import { getImageUrl, PLACEHOLDER_IMAGE } from './constants';

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_LONG = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

function safeFormat(date: Date, options: Intl.DateTimeFormatOptions): string {
  try {
    const formatted = date.toLocaleDateString('es-AR', options);
    if (formatted && formatted !== date.toISOString()) return formatted;
  } catch {}
  return '';
}

function manualFormat(date: Date, options: Intl.DateTimeFormatOptions): string {
  const parts: string[] = [];
  if (options.weekday === 'short') parts.push(DAYS_SHORT[date.getDay()]);
  if (options.weekday === 'long') parts.push(DAYS_SHORT[date.getDay()]);
  if (options.day === 'numeric') parts.push(String(date.getDate()));
  if (options.month === 'short') parts.push(MONTHS_SHORT[date.getMonth()]);
  if (options.month === 'long') parts.push(MONTHS_LONG[date.getMonth()]);
  if (options.hour === '2-digit' || options.hour === 'numeric') {
    const h = date.getHours();
    parts.push(`${String(h).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
  }
  return parts.join(' ');
}

export const getEventId = (event: any): string => String(event?.id_event || event?.id || event?._id || '');

export const getEventImage = (event: any): string =>
  getImageUrl(event?.thumbnail_url || event?.image || event?.images?.[0]) || PLACEHOLDER_IMAGE;

export const getEventLocation = (event: any): string =>
  event?.ubication || event?.location || event?.place || 'Ubicacion a confirmar';

export const getEventCategory = (event: any): string =>
  event?.interests?.[0]?.name || event?.category || 'Evento';

export const formatEventDateShort = (dateString?: string): string => {
  if (!dateString) return 'Proximamente';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Proximamente';
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
  return safeFormat(date, opts) || manualFormat(date, opts);
};

export const formatEventDateFeed = (dateString?: string): string => {
  if (!dateString) return 'Proximamente';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Proximamente';
  const opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
  return safeFormat(date, opts) || manualFormat(date, opts);
};

export const formatEventPrice = (price: any): string => {
  const amount = Number(price);
  if (!amount) return 'Gratis';
  return `$${amount.toLocaleString('es-AR')}`;
};
