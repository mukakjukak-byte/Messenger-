/* ═══════════════════════ Н-Мс — клиент ═══════════════════════ */
(() => {
'use strict';

const SERVER = (window.NMS_SERVER || '').replace(/\/$/, '');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const layer = $('#layer');
const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// ─────────── Иконки ───────────
const P = {
  menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  send: 'M3.4 20.4 20.85 12.92c.81-.35.81-1.49 0-1.84L3.4 3.6c-.66-.29-1.39.2-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z',
  mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
  attach: 'M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 0 1 5 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 0 0 5 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z',
  smile: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z',
  more: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  checks: 'M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41 6 19l1.41-1.41L1.83 12 .41 13.41z',
  clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
  reply: 'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
  forward: 'M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z',
  copy: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  delete: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  pin: 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z',
  group: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
  channel: 'M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z',
  person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  personAdd: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  bookmark: 'M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z',
  settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  moon: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
  logout: 'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z',
  bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  bellOff: 'M20 18.69 7.84 6.14 5.27 3.49 4 4.76l2.8 2.8v.01c-.52.99-.8 2.16-.8 3.42v5l-2 2v1h13.73l2 2L21 19.72l-1-1.03zM12 22c1.11 0 2-.89 2-2h-4c0 1.11.89 2 2 2zm6-7.32V11c0-3.08-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68c-.15.03-.29.08-.42.12-.1.03-.2.07-.3.11h-.01c-.01 0-.01 0-.02.01-.23.09-.46.2-.68.31 0 0-.01 0-.01.01L18 14.68z',
  volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  block: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9A7.902 7.902 0 0 1 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1A7.902 7.902 0 0 1 20 12c0 4.42-3.58 8-8 8z',
  play: 'M8 5.14v13.72c0 .79.87 1.27 1.54.84l10.79-6.86a1 1 0 0 0 0-1.69L9.54 4.3C8.87 3.87 8 4.35 8 5.14z',
  pause: 'M7 19h3V5H7v14zm7-14v14h3V5h-3z',
  file: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  image: 'M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
  down: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  at: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10h5v-2h-5c-4.34 0-8-3.66-8-8s3.66-8 8-8 8 3.66 8 8v1.43c0 .79-.71 1.57-1.5 1.57s-1.5-.78-1.5-1.57V12c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5c1.38 0 2.64-.56 3.54-1.47.65.89 1.77 1.47 2.96 1.47 1.97 0 3.5-1.6 3.5-3.57V12c0-5.52-4.48-10-10-10zm0 13c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z',
  info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
  mail: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
  archive: 'M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5 6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z',
  palette: 'M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  chat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z',
  star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  text: 'M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z',
  phone: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
  videocam: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
  videocamOff: 'M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.54-.18L19.73 21 21 19.73 3.27 2z',
  micOff: 'M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z',
  callEnd: 'M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z',
  poll: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z',
  timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  circle: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-13c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5z',
  trophy: 'M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94A5.01 5.01 0 0 0 11 15.9V19H7v2h10v-2h-4v-3.1a5.01 5.01 0 0 0 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
  notes: 'M3 18h12v-2H3v2zM3 6v2h18V6H3zm0 7h18v-2H3v2z',
  translate: 'M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z',
  refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
};
const ic = (n, s = 24, cls = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" class="${cls}"><path d="${P[n]}"/></svg>`;

// ─────────── Утилиты ───────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const src = (u) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : SERVER + u);
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
const pad = (n) => String(n).padStart(2, '0');
const hm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const sameDay = (a, b) => { const x = new Date(a), y = new Date(b); return x.toDateString() === y.toDateString(); };
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
function listTime(t) {
  if (!t) return '';
  const d = new Date(t), n = new Date();
  if (sameDay(t, n)) return hm(t);
  if ((n - d) < 6 * 864e5) return WD[d.getDay()];
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
}
function dayLabel(t) {
  const d = new Date(t), n = new Date();
  if (sameDay(t, n)) return 'Сегодня';
  if (sameDay(t, n - 864e5)) return 'Вчера';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : ''}`;
}
function lastSeen(u) {
  if (!u) return '';
  if (u.online) return L('в сети', 'на районе');
  if (!u.lastSeen) return L('был(а) недавно', 'давно не видно');
  const diff = Date.now() - u.lastSeen;
  if (diff < 60e3) return 'был(а) только что';
  if (diff < 3600e3) { const m = Math.floor(diff / 60e3); return `был(а) ${m} ${plural(m, 'минуту', 'минуты', 'минут')} назад`; }
  if (sameDay(u.lastSeen, Date.now())) return `был(а) сегодня в ${hm(u.lastSeen)}`;
  if (sameDay(u.lastSeen, Date.now() - 864e5)) return `был(а) вчера в ${hm(u.lastSeen)}`;
  const d = new Date(u.lastSeen);
  return `был(а) ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
const fmtSize = (b) => !b ? '' : b < 1024 ? `${b} Б` : b < 1048576 ? `${(b / 1024).toFixed(1)} КБ` : `${(b / 1048576).toFixed(1)} МБ`;
const fmtDur = (s) => { s = Math.max(0, Math.round(s || 0)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
function formatText(t) {
  let s = esc(t);
  s = s.replace(/```([\s\S]+?)```/g, '<code style="display:block;white-space:pre-wrap;background:rgba(0,0,0,.15);padding:6px 8px;border-radius:8px;font-family:monospace">$1</code>');
  s = s.replace(/`([^`\n]+)`/g, '<code style="background:rgba(0,0,0,.15);padding:1px 5px;border-radius:5px;font-family:monospace">$1</code>');
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
  s = s.replace(/__([^_\n]+)__/g, '<i>$1</i>');
  s = s.replace(/~~([^~\n]+)~~/g, '<s>$1</s>');
  s = s.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  return s;
}
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter() : null;
function isEmojiOnly(t) {
  if (!t || t.length > 40 || !/^[\p{Extended_Pictographic}\p{Emoji_Component}‍️\s]+$/u.test(t) || /^[\d#*\s]+$/.test(t)) return false;
  const n = seg ? [...seg.segment(t.replace(/\s/g, ''))].length : t.length;
  return n <= 3;
}
function initials(name) {
  const p = String(name || '?').trim().split(/\s+/);
  return esc(((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase());
}
function avatarHtml(o, size = '', online = false) {
  if (!o) return `<div class="avatar ${size} c5">?</div>`;
  if (o.bot) return `<div class="avatar ${size} bot-av"><span>😎</span>${online ? '<span class="dot"></span>' : ''}</div>`;
  if (o.type === 'saved') return `<div class="avatar ${size} saved-av">${ic('bookmark', size === 'lg' ? 56 : size === 'sm' ? 20 : 26)}</div>`;
  const img = o.avatar ? ` style="background-image:url('${esc(src(o.avatar))}')"` : '';
  const txt = o.avatar ? '' : initials(o.name || o.title);
  return `<div class="avatar ${size} c${(o.color ?? o.id ?? 0) % 8}"${img}>${txt}${online ? '<span class="dot"></span>' : ''}</div>`;
}
function hashStr(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
function waveBars(seed, n = 34) {
  let x = hashStr(seed) || 1; const out = [];
  for (let i = 0; i < n; i++) { x = (x * 16807) % 2147483647; out.push(5 + (x % 22) * (0.55 + 0.45 * Math.sin(i / 3))); }
  return out.map((h) => Math.max(4, Math.min(28, Math.round(h))));
}

// ─────────── Настройки ───────────
const ACCENTS = [
  ['#4a8cff', '#7b5cff'], ['#2aabee', '#229ed9'], ['#00b09b', '#4fd18b'], ['#ff6a88', '#ff99ac'],
  ['#f857a6', '#ff5858'], ['#fc9a3c', '#f5576c'], ['#8e2de2', '#4a00e0'], ['#434343', '#7a7a7a'],
];
const defaults = { style: 'rayon', slang: true, theme: 'dark', accent: 0, sounds: true, notify: true, bgNotify: true, effects: true, fontSize: 15.5, enterSend: true, tod: true };
const settings = Object.assign({}, defaults, JSON.parse(localStorage.getItem('nms_settings') || '{}'));
const saveSettings = () => { localStorage.setItem('nms_settings', JSON.stringify(settings)); applySettings(); };
function applySettings() {
  document.documentElement.dataset.fx = settings.effects ? 'on' : 'off';
  applyTod();
  const dark = settings.theme === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : settings.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.dataset.style = settings.style;
  const [a, b] = ACCENTS[settings.accent] || ACCENTS[0];
  const st = document.documentElement.style;
  if (settings.style === 'rayon') { st.removeProperty('--accent'); st.removeProperty('--accent-2'); }
  else { st.setProperty('--accent', a); st.setProperty('--accent-2', b); }
  document.documentElement.style.setProperty('--msg-size', settings.fontSize + 'px');
  $('meta[name=theme-color]').content = settings.style === 'rayon' ? (dark ? '#1c1915' : '#f6f0e4') : dark ? '#17212b' : '#ffffff';
}
applySettings();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applySettings);

// ─────────── Пацанский сленг ───────────
const L = (normal, slang) => (settings.slang ? slang : normal);

// ─────────── Звуки (сгенерированы в ElevenLabs) ───────────
// send — отправка, incoming — сообщение в другом чате, inchat — в открытом чате, notify — уведомление,
// reaction — реакция, friend — заявка в друзья, record — запись голосового, error — ошибка
const SND = ['send', 'incoming', 'notify', 'inchat', 'reaction', 'friend', 'record', 'error', 'pop', 'welcome', 'bot', 'botthink', 'botsearch', 'bothello', 'botremember', 'levelup', 'story', 'connected', 'hangup'];
const RAYON_SND = ['send', 'incoming', 'notify', 'friend', 'pop', 'welcome'];
const sounds = {};
function getSound(n) {
  const u = `sounds/${settings.style === 'rayon' && RAYON_SND.includes(n) ? 'rayon/' : ''}${n}.mp3`;
  if (!sounds[u]) { const a = new Audio(u); a.preload = 'auto'; sounds[u] = a; }
  return sounds[u];
}
const VOL = { levelup: .6, story: .45, connected: .6, hangup: .55, bot: .6, botthink: .35, botsearch: .4, bothello: .8, botremember: .8, send: .45, incoming: .7, notify: .75, inchat: .4, reaction: .5, friend: .7, record: .55, error: .5, pop: .45, welcome: .6 };
const lastPlay = {};
function play(n) {
  if (!settings.sounds) return;
  const t = Date.now(); if (t - (lastPlay[n] || 0) < 90) return; lastPlay[n] = t;
  try { const a = getSound(n).cloneNode(); a.volume = VOL[n] ?? .6; a.play().catch(() => {}); } catch { /* ignore */ }
}
setTimeout(() => SND.forEach(getSound), 1500);
// эффекты на весь экран (effects.js)
function fx(name) { if (settings.effects && name && window.NMSFx) NMSFx.run(name); }
function burstAt(el, emoji, n) {
  if (!settings.effects || !el || !window.NMSFx) return;
  const r = el.getBoundingClientRect(); NMSFx.burst(r.left + r.width / 2, r.top + r.height / 2, emoji, n);
}
// плавная смена темы «кругом» от точки нажатия
function withReveal(e, fn) {
  if (!document.startViewTransition || !settings.effects || matchMedia('(prefers-reduced-motion: reduce)').matches) return fn();
  const x = e?.clientX ?? innerWidth / 2; const y = e?.clientY ?? innerHeight / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const t = document.startViewTransition(fn);
  t.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 600, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
function vibrate(ms = 15) { try { navigator.vibrate?.(ms); } catch { /* ignore */ } }

// ─────────── API ───────────
const S = {
  token: localStorage.getItem('nms_token'), me: null, chats: new Map(), current: null,
  msgs: new Map(), hasMore: new Map(), users: new Map(), members: new Map(), typing: new Map(),
  folder: 'all', query: '', globalResults: [], reply: null, edit: null, drafts: {}, socket: null, config: {},
  showArchive: false, connected: false, botStatus: new Map(), friends: { friends: [], incoming: [], outgoing: [] },
};

async function api(path, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (S.token) headers.Authorization = `Bearer ${S.token}`;
  let body = opts.body;
  if (body && !(body instanceof Blob) && typeof body === 'object') { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  let r;
  try { r = await fetch(SERVER + path, { method: opts.method || (body ? 'POST' : 'GET'), headers, body }); }
  catch { throw new Error('Нет связи с сервером'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && S.me) { logout(true); }
  if (!r.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

function upload(file, onProgress, name) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', SERVER + '/api/upload');
    x.setRequestHeader('Authorization', `Bearer ${S.token}`);
    x.setRequestHeader('X-File-Name', encodeURIComponent(name || file.name || 'file'));
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => { try { const d = JSON.parse(x.responseText); x.status < 300 ? resolve(d) : reject(new Error(d.error || 'Ошибка загрузки')); } catch { reject(new Error('Ошибка загрузки')); } };
    x.onerror = () => reject(new Error('Нет связи с сервером'));
    x.send(file);
  });
}

// ─────────── Тосты ───────────
function toast(text, opts = {}) {
  const el = document.createElement('div');
  el.className = 'toast' + (opts.html ? '' : ' simple');
  el.innerHTML = opts.html || esc(text);
  $('#toasts').append(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  el.onclick = () => { opts.onClick?.(); close(); };
  setTimeout(close, opts.time || 3000);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}

// ─────────── Кнопка «назад» (Android и браузер) ───────────
const backStack = [];
function pushBack(fn) { backStack.push(fn); history.pushState({ nms: backStack.length }, ''); }
function popBack() { if (backStack.length) history.back(); }
window.addEventListener('popstate', () => { const fn = backStack.pop(); fn?.(); });

// ─────────── Ripple ───────────
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest('.btn, .icon-btn, .chat-item, .menu button, .action-row, .drawer-list button, .user-pick, .quick-actions button, .fab, .send-btn');
  if (!t) return;
  const r = t.getBoundingClientRect(); const size = Math.max(r.width, r.height);
  const s = document.createElement('span'); s.className = 'ripple';
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  t.append(s); setTimeout(() => s.remove(), 600);
});

// ═══════════════════════ ВХОД / РЕГИСТРАЦИЯ ═══════════════════════
function renderAuth(mode = 'login', email = '') {
  app.innerHTML = `
  <div class="auth">
    <div class="blob b1"></div><div class="blob b2"></div>
    <div class="auth-card" id="auth-card"></div>
  </div>`;
  if (mode === 'verify') return renderVerify(email, 'verify');
  renderAuthForm(mode);
}

function renderAuthForm(mode) {
  const card = $('#auth-card');
  const reg = mode === 'register';
  card.innerHTML = `
    <div class="logo-big"><span>Н</span></div>
    <h1>Н-Мс</h1>
    <p class="sub">${reg ? L('Создайте аккаунт — нужна только почта.<br>Без номера телефона.', 'Впишись в движ — нужна только почта.<br>Номер не нужен.') : L('Быстрый и красивый мессенджер.<br>Войдите по электронной почте.', 'Айда на район!<br>Заходи по почте.')}</p>
    <div class="tabs"><div class="slider" style="transform:translateX(${reg ? '100%' : '0'})"></div>
      <button data-m="login" class="${reg ? '' : 'on'}">${L('Вход', 'Зайти')}</button><button data-m="register" class="${reg ? 'on' : ''}">${L('Регистрация', 'Вписаться')}</button></div>
    <form id="auth-form" class="fade-swap" autocomplete="on">
      ${reg ? `<div class="field"><input id="f-name" placeholder=" " maxlength="64" autocomplete="name" required><label>Ваше имя</label></div>` : ''}
      <div class="field"><input id="f-email" type="email" placeholder=" " autocomplete="email" required><label>Электронная почта</label></div>
      <div class="field"><input id="f-pass" type="password" placeholder=" " minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}" required><label>Пароль</label>
        <button type="button" class="eye" id="eye">${ic('eye', 20)}</button></div>
      <div class="err" id="auth-err"></div>
      <button class="btn" id="auth-btn">${reg ? L('Создать аккаунт', 'Вписаться') : L('Войти', 'Айда')}</button>
    </form>
    ${reg ? '' : '<button class="link" id="forgot">Забыли пароль?</button>'}`;
  $$('.tabs button', card).forEach((b) => b.onclick = () => { if (b.dataset.m !== mode) { play('pop'); renderAuthForm(b.dataset.m); } });
  $('#eye').onclick = () => { const p = $('#f-pass'); p.type = p.type === 'password' ? 'text' : 'password'; };
  $('#forgot')?.addEventListener('click', () => renderForgot());
  $('#auth-form').onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#auth-btn'); const err = $('#auth-err'); err.textContent = '';
    const email = $('#f-email').value.trim(); const password = $('#f-pass').value;
    btn.disabled = true; btn.innerHTML = '<div class="spinner"></div>';
    try {
      const r = reg ? await api('/api/auth/register', { body: { email, password, name: $('#f-name').value.trim() } })
        : await api('/api/auth/login', { body: { email, password } });
      if (r.needVerify) return renderVerify(r.email, 'verify');
      onLoggedIn(r);
    } catch (ex) {
      err.textContent = ex.message; card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); vibrate(40);
      btn.disabled = false; btn.textContent = reg ? L('Создать аккаунт', 'Вписаться') : L('Войти', 'Айда');
    }
  };
}

function codeInputs() {
  return `<div class="code-inputs">${Array.from({ length: 6 }, () => '<input inputmode="numeric" maxlength="1" autocomplete="one-time-code">').join('')}</div>`;
}
function bindCode(onFull) {
  const ins = $$('.code-inputs input');
  ins.forEach((inp, i) => {
    inp.oninput = () => {
      const v = inp.value.replace(/\D/g, '');
      if (v.length > 1) { v.split('').slice(0, 6 - i).forEach((d, k) => { ins[i + k].value = d; }); ins[Math.min(5, i + v.length - 1)].focus(); }
      else { inp.value = v; if (v && i < 5) ins[i + 1].focus(); }
      const code = ins.map((x) => x.value).join('');
      if (code.length === 6) onFull(code);
    };
    inp.onkeydown = (e) => { if (e.key === 'Backspace' && !inp.value && i > 0) ins[i - 1].focus(); };
  });
  setTimeout(() => ins[0].focus(), 100);
  return () => ins.map((x) => x.value).join('');
}

function renderVerify(email, purpose) {
  const card = $('#auth-card');
  card.innerHTML = `
    <div class="logo-big"><span>${ic('mail', 44)}</span></div>
    <h1>Проверьте почту</h1>
    <p class="sub">Мы отправили 6-значный код на<br><b>${esc(email)}</b></p>
    <div class="fade-swap">${codeInputs()}
    ${purpose === 'reset' ? `<div class="field"><input id="f-newpass" type="password" placeholder=" " minlength="6"><label>Новый пароль</label></div>` : ''}
    <div class="err" id="auth-err"></div>
    <button class="btn" id="v-btn">${purpose === 'reset' ? 'Сменить пароль' : 'Подтвердить'}</button></div>
    <button class="link" id="resend">Отправить код ещё раз</button><br>
    <button class="link" id="back-login" style="color:var(--text-2)">← Назад</button>`;
  const getCode = bindCode((c) => { if (purpose === 'verify') submit(c); });
  const submit = async (code) => {
    const btn = $('#v-btn'); const err = $('#auth-err'); err.textContent = '';
    btn.disabled = true; btn.innerHTML = '<div class="spinner"></div>';
    try {
      const r = purpose === 'reset'
        ? await api('/api/auth/reset', { body: { email, code, password: $('#f-newpass').value } })
        : await api('/api/auth/verify', { body: { email, code } });
      onLoggedIn(r);
    } catch (ex) {
      err.textContent = ex.message; card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      btn.disabled = false; btn.textContent = purpose === 'reset' ? 'Сменить пароль' : 'Подтвердить';
    }
  };
  $('#v-btn').onclick = () => submit(getCode());
  $('#resend').onclick = async () => {
    try { await api('/api/auth/resend', { body: { email, purpose } }); toast('Код отправлен повторно'); } catch (e) { toast(e.message); }
  };
  $('#back-login').onclick = () => renderAuthForm('login');
}

function renderForgot() {
  const card = $('#auth-card');
  card.innerHTML = `
    <div class="logo-big"><span>${ic('lock', 44)}</span></div>
    <h1>Восстановление</h1>
    <p class="sub">Укажите почту — пришлём код для смены пароля</p>
    <form id="fg" class="fade-swap"><div class="field"><input id="f-email" type="email" placeholder=" " required><label>Электронная почта</label></div>
    <div class="err" id="auth-err"></div><button class="btn" id="fg-btn">Получить код</button></form>
    <button class="link" id="back-login" style="color:var(--text-2)">← Назад</button>`;
  $('#back-login').onclick = () => renderAuthForm('login');
  $('#fg').onsubmit = async (e) => {
    e.preventDefault();
    const email = $('#f-email').value.trim();
    const btn = $('#fg-btn'); btn.disabled = true; btn.innerHTML = '<div class="spinner"></div>';
    try { await api('/api/auth/forgot', { body: { email } }); renderVerify(email, 'reset'); }
    catch (ex) { $('#auth-err').textContent = ex.message; btn.disabled = false; btn.textContent = 'Получить код'; }
  };
}

function onLoggedIn(r) {
  S.token = r.token; S.me = r.user;
  localStorage.setItem('nms_token', r.token);
  play('welcome'); vibrate(30);
  startApp();
}

async function logout(silent) {
  await disablePush().catch(() => {});
  if (!silent) { try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ } }
  localStorage.removeItem('nms_token');
  S.socket?.disconnect();
  location.reload();
}

// ═══════════════════════ ОСНОВНОЕ ПРИЛОЖЕНИЕ ═══════════════════════
async function startApp() {
  try {
    S.me = await api('/api/me');
    const chats = await api('/api/chats');
    S.chats = new Map(chats.map((c) => [c.id, c]));
  } catch (e) {
    if (!S.me) {
      if (e.message === 'Нет связи с сервером') {
        app.innerHTML = `<div class="auth"><div class="auth-card"><div class="logo-big"><span>Н</span></div><h1>Нет связи</h1>
        <p class="sub">Не удаётся подключиться к серверу Н-Мс.<br>Проверьте интернет.</p><button class="btn" onclick="location.reload()">Повторить</button></div></div>`;
        return;
      }
      localStorage.removeItem('nms_token'); S.token = null; return renderAuth();
    }
  }
  renderLayout();
  lockApp();
  connectSocket();
  loadFriends();
  loadStories();
  setTimeout(() => checkUpdate(), 4000);
  requestNotify().then(setupPush);
  const qc = Number(new URLSearchParams(location.search).get('chat'));
  if (qc) { history.replaceState(null, '', location.pathname); setTimeout(() => openChat(qc), 300); }
  NP?.launchChat?.().then((r) => r?.chatId && setTimeout(() => openChat(Number(r.chatId)), 300)).catch(() => {});
}

function renderLayout() {
  app.innerHTML = `
  <div class="layout" id="layout">
    <aside class="sidebar">
      <div class="side-head">
        <button class="icon-btn" id="menu-btn" title="Меню" style="position:relative">${ic('menu')}<span id="menu-badge"></span></button>
        <label class="search">${ic('search', 20)}<input id="search" placeholder="${L('Поиск', 'Пробить по базе')}" autocomplete="off"></label>
      </div>
      <div id="update-bar"></div>
      <div class="stories" id="stories"></div>
      <div class="folders" id="folders"></div>
      <div class="chat-list" id="chat-list"></div>
      <button class="fab" id="fab" title="Новый чат">${ic('edit', 26)}</button>
    </aside>
    <main class="main" id="main"></main>
  </div>`;
  $('#menu-btn').onclick = openDrawer;
  $('#fab').onclick = (e) => openNewMenu(e.currentTarget);
  let st;
  $('#search').oninput = (e) => {
    S.query = e.target.value.trim(); renderChatList();
    clearTimeout(st);
    st = setTimeout(async () => {
      if (S.query.length < 2) { S.globalResults = []; return renderChatList(); }
      try { S.globalResults = await api(`/api/users/search?q=${encodeURIComponent(S.query)}`); } catch { S.globalResults = []; }
      renderChatList();
    }, 300);
  };
  renderFolders(); renderChatList(); renderMainEmpty();
}

// ─────────── Папки и список чатов ───────────
const FOLDERS = () => [
  ['all', 'Все'], ['private', L('Личные', 'Свои')], ['group', L('Группы', 'Движ')], ['channel', 'Каналы'], ['unread', L('Непрочитанные', 'Не читал')],
];
function folderFilter(c, f) {
  if (f === 'all') return true;
  if (f === 'unread') return c.unread > 0;
  if (f === 'private') return c.type === 'private' || c.type === 'saved';
  return c.type === f;
}
function renderFolders() {
  const el = $('#folders'); if (!el) return;
  const list = [...S.chats.values()].filter((c) => !c.archived);
  el.innerHTML = FOLDERS().map(([k, n]) => {
    const cnt = list.filter((c) => folderFilter(c, k) && c.unread > 0 && !c.muted).length;
    return `<button data-f="${k}" class="${S.folder === k ? 'on' : ''}">${n}${cnt ? `<span class="cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  $$('button', el).forEach((b) => b.onclick = () => { S.folder = b.dataset.f; S.showArchive = false; renderFolders(); renderChatList(true); });
}

function chatTitle(c) {
  if (!c) return '';
  if (c.type === 'saved') return L('Избранное', 'Нычка');
  if (c.type === 'private') return c.peer?.name || 'Удалённый аккаунт';
  return c.title;
}
function chatAvatarObj(c) {
  if (c.type === 'private') return c.peer || { name: 'У', id: 0 };
  if (c.type === 'saved') return { type: 'saved' };
  return { ...c, name: c.title };
}
function previewText(m) {
  if (!m) return '';
  if (m.deleted) return 'Сообщение удалено';
  switch (m.type) {
    case 'image': return '🖼 ' + (m.text || 'Фото');
    case 'video': return '🎬 ' + (m.text || 'Видео');
    case 'file': return '📎 ' + (m.fileName || 'Файл');
    case 'voice': return '🎤 Голосовое сообщение';
    case 'sticker': return m.text + ' Стикер';
    case 'circle': return '⭕ Видеосообщение';
    case 'poll': return '📊 ' + (m.poll?.question || m.text);
    case 'call': return (m.meta?.video ? '📹 ' : '📞 ') + ({ done: 'Звонок', busy: 'Занято', declined: 'Отклонённый звонок' }[m.meta?.status] || (m.userId === S.me?.id ? 'Отменённый звонок' : 'Пропущенный звонок'));
    default: return m.text;
  }
}
function typingText(chatId) {
  const t = S.typing.get(chatId); if (!t || !t.size) return '';
  const arr = [...t.values()];
  const c = S.chats.get(chatId);
  const what = arr[0].kind === 'recording' ? L('записывает голосовое', 'надиктовывает') : L('печатает', 'строчит');
  if (c?.type === 'private') return what;
  return arr.length > 1 ? `${arr.length} ${plural(arr.length, 'человек', 'человека', 'человек')} ${L('печатают', 'строчат')}` : `${arr[0].name} ${what}`;
}
const sortChats = (a, b) => (b.pinned - a.pinned) || ((b.lastMessage?.createdAt || b.createdAt) - (a.lastMessage?.createdAt || a.createdAt));

function chatItemHtml(c, i) {
  const m = c.lastMessage; const tt = typingText(c.id);
  const mine = m && m.userId === S.me.id && c.type !== 'saved';
  let prev = '';
  if (tt) prev = `<span class="typing-text">${esc(tt)}<span class="dots"><i></i><i></i><i></i></span></span>`;
  else if (m) {
    const author = m.type === 'system' ? '' : mine ? 'Вы: ' : (c.type === 'group' && m.authorName ? `${m.authorName.split(' ')[0]}: ` : '');
    prev = (author ? `<b>${esc(author)}</b>` : '') + esc(previewText(m));
  } else prev = c.type === 'saved' ? 'Сохраняйте сюда заметки и файлы' : 'Нет сообщений';
  const ticks = mine && m.type !== 'system' ? ic(c.othersReadId >= m.id ? 'checks' : 'check', 16) : '';
  const icon = c.type === 'group' ? ic('group', 16) : c.type === 'channel' ? ic('channel', 16) : '';
  return `<div class="chat-item ${S.current === c.id ? 'active' : ''}" data-id="${c.id}" style="animation-delay:${Math.min(i, 14) * 25}ms">
    ${avatarHtml(chatAvatarObj(c), '', c.type === 'private' && c.peer?.online)}
    <div class="info">
      <div class="row"><div class="name">${icon}${esc(chatTitle(c))}${c.type === 'private' ? stEmo(c.peer) : ''}${c.ttl ? `<span class="ttl-mini">${ic('timer', 13)}</span>` : ''}${c.muted ? ic('bellOff', 14) : ''}</div><div class="time">${ticks}${listTime(m?.createdAt || c.createdAt)}</div></div>
      <div class="row"><div class="preview">${prev}</div>${c.unread ? `<span class="badge ${c.muted ? 'muted' : ''} ${bumpBadge(c) ? 'bump' : ''}">${c.unread > 999 ? '999+' : c.unread}</span>` : c.pinned ? ic('pin', 16, 'pin-ic') : ''}</div>
    </div></div>`;
}

const prevUnread = new Map();
function bumpBadge(c) { const was = prevUnread.get(c.id); prevUnread.set(c.id, c.unread); return was !== undefined && c.unread > was; }
let listAnimated = false;
function renderChatList(animate) {
  const el = $('#chat-list'); if (!el) return;
  // FLIP: запоминаем, где были чаты, чтобы плавно переставить их
  const before = new Map();
  if (!animate && settings.effects) $$('.chat-item[data-id]', el).forEach((x) => before.set(x.dataset.id, x.getBoundingClientRect().top));
  const q = S.query.toLowerCase();
  let list = [...S.chats.values()];
  let html = '';
  if (q) {
    list = list.filter((c) => chatTitle(c).toLowerCase().includes(q) || (c.peer?.username || '').toLowerCase().includes(q.replace('@', '')));
    if (list.length) html += `<div class="section-title">Чаты</div>` + list.sort(sortChats).map(chatItemHtml).join('');
    const known = new Set([...S.chats.values()].filter((c) => c.type === 'private').map((c) => c.peer?.id));
    const glob = S.globalResults.filter((u) => !known.has(u.id));
    if (glob.length) {
      html += `<div class="section-title">Глобальный поиск</div>` + glob.map((u, i) => `
        <div class="chat-item" data-user="${u.id}" style="animation-delay:${i * 30}ms">${avatarHtml(u, '', u.online)}
        <div class="info"><div class="row"><div class="name">${esc(u.name)}</div></div>
        <div class="row"><div class="preview">${u.username ? '@' + esc(u.username) + ' · ' : ''}ID ${esc(u.publicId || '')}</div></div></div></div>`).join('');
    }
    if (!html) html = `<div class="empty"><div class="big">🔍</div>${L('Ничего не найдено.', 'Никого не пробили.')}<br>Ищите по имени, @юзернейму, почте или ID.</div>`;
  } else {
    const archived = list.filter((c) => c.archived);
    if (S.showArchive) {
      html = `<div class="chat-item" id="arch-back"><div class="avatar c5">${ic('back')}</div><div class="info"><div class="name">Архив</div></div></div>`
        + archived.sort(sortChats).map(chatItemHtml).join('');
    } else {
      list = list.filter((c) => !c.archived && folderFilter(c, S.folder)).sort(sortChats);
      if (archived.length && S.folder === 'all') {
        const u = archived.reduce((s, c) => s + (c.unread || 0), 0);
        html += `<div class="chat-item" id="arch-open"><div class="avatar" style="background:var(--text-3)">${ic('archive')}</div>
          <div class="info"><div class="row"><div class="name">Архив</div></div><div class="row"><div class="preview">${archived.map((c) => esc(chatTitle(c))).join(', ')}</div>${u ? `<span class="badge muted">${u}</span>` : ''}</div></div></div>`;
      }
      html += list.map(chatItemHtml).join('');
      if (!list.length) html += `<div class="empty"><div class="big">💬</div>${L('Здесь пока пусто.<br>Нажмите ✏️, чтобы начать общение.', 'Тут пока тихо.<br>Добавь своих по ID — и айда базарить!')}</div>`;
    }
  }
  el.innerHTML = html;
  if (!animate && listAnimated) $$('.chat-item', el).forEach((x) => x.style.animation = 'none');
  listAnimated = true;
  if (before.size) {
    $$('.chat-item[data-id]', el).forEach((x) => {
      const was = before.get(x.dataset.id); if (was === undefined) return;
      const dy = was - x.getBoundingClientRect().top;
      if (Math.abs(dy) > 2) x.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1.1)' });
    });
  }
  $$('.chat-item[data-id]', el).forEach((x) => {
    x.onclick = () => openChat(Number(x.dataset.id));
    x.oncontextmenu = (e) => { e.preventDefault(); chatItemMenu(Number(x.dataset.id), e.clientX, e.clientY); };
    longPress(x, (e) => chatItemMenu(Number(x.dataset.id), e.clientX, e.clientY));
  });
  $$('.chat-item[data-user]', el).forEach((x) => x.onclick = () => openPrivate(Number(x.dataset.user)));
  $('#arch-open')?.addEventListener('click', () => { S.showArchive = true; renderChatList(true); });
  $('#arch-back')?.addEventListener('click', () => { S.showArchive = false; renderChatList(true); });
  renderStories();
}

function longPress(el, fn) {
  let t, sx, sy;
  el.addEventListener('touchstart', (e) => {
    const p = e.touches[0]; sx = p.clientX; sy = p.clientY;
    t = setTimeout(() => { vibrate(20); fn({ clientX: sx, clientY: sy }); el.dataset.lp = '1'; setTimeout(() => delete el.dataset.lp, 400); }, 450);
  }, { passive: true });
  el.addEventListener('touchmove', (e) => { const p = e.touches[0]; if (Math.hypot(p.clientX - sx, p.clientY - sy) > 10) clearTimeout(t); }, { passive: true });
  el.addEventListener('touchend', () => clearTimeout(t));
  el.addEventListener('click', (e) => { if (el.dataset.lp) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  el.addEventListener('contextmenu', (e) => { if ('ontouchstart' in window) e.preventDefault(); });
}

function chatItemMenu(id, x, y) {
  const c = S.chats.get(id); if (!c) return;
  const items = [
    [c.pinned ? 'Открепить' : 'Закрепить', 'pin', () => patchChat(id, { pinned: !c.pinned })],
    [c.muted ? 'Включить уведомления' : 'Без звука', c.muted ? 'bell' : 'bellOff', () => patchChat(id, { muted: !c.muted })],
    [c.archived ? 'Вернуть из архива' : 'В архив', 'archive', () => patchChat(id, { archived: !c.archived })],
  ];
  if (c.unread) items.push(['Отметить прочитанным', 'checks', () => { const m = c.lastMessage; if (m) S.socket.emit('chat:read', { chatId: id, messageId: m.id }); }]);
  if (c.type !== 'saved') items.push([c.type === 'private' ? 'Удалить чат' : 'Покинуть', 'delete', () => leaveChat(id), true]);
  showMenu(items, x, y);
}
async function patchChat(id, body) {
  try { const c = await api(`/api/chats/${id}`, { method: 'PATCH', body }); S.chats.set(id, c); renderChatList(); renderFolders(); if (S.current === id) renderChatHead(); }
  catch (e) { toast(e.message); }
}
async function leaveChat(id) {
  const c = S.chats.get(id);
  if (!await confirmBox(c.type === 'private' ? 'Удалить этот чат у себя?' : `Покинуть «${chatTitle(c)}»?`, c.type === 'private' ? 'Удалить' : 'Покинуть')) return;
  try {
    await api(`/api/chats/${id}/members/${S.me.id}`, { method: 'DELETE' });
    S.chats.delete(id); S.msgs.delete(id);
    if (S.current === id) closeChat();
    renderChatList(); renderFolders();
  } catch (e) { toast(e.message); }
}

// ─────────── Меню ───────────
function showMenu(items, x, y, extra) {
  closeMenus();
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const m = document.createElement('div'); m.className = 'menu';
  m.innerHTML = items.map(([t, i, , d], k) => `<button data-k="${k}" class="${d ? 'danger' : ''}">${ic(i, 20)}<span>${esc(t)}</span></button>`).join('');
  layer.append(bd, m);
  const r = m.getBoundingClientRect();
  const left = Math.min(x, innerWidth - r.width - 8), top = Math.min(y, innerHeight - r.height - 8);
  m.style.left = Math.max(8, left) + 'px'; m.style.top = Math.max(8, top) + 'px';
  m.style.transformOrigin = `${x - left}px ${y - top}px`;
  if (extra) { extra.style.left = Math.max(8, Math.min(x - 40, innerWidth - 380)) + 'px'; extra.style.top = Math.max(8, Math.max(8, top) - 64) + 'px'; layer.append(extra); }
  bd.onclick = closeMenus; bd.oncontextmenu = (e) => { e.preventDefault(); closeMenus(); };
  $$('button', m).forEach((b) => b.onclick = () => { closeMenus(); items[b.dataset.k][2](); });
}
function closeMenus() { $$('.backdrop:not(.dim), .menu, .react-bar', layer).forEach((e) => e.remove()); }

function openNewMenu(btn) {
  const r = btn.getBoundingClientRect();
  showMenu([
    [L('Новое сообщение', 'Подвалить к своему'), 'person', () => openContacts()],
    [L('Добавить друга по ID', 'Добавить пацана по ID'), 'personAdd', () => openFriends()],
    [L('Создать группу', 'Собрать движ'), 'group', () => openCreateGroup('group')],
    ['Создать канал', 'channel', () => openCreateGroup('channel')],
  ], r.left - 190, r.top - 200);
}

// ─────────── Боковое меню ───────────
function openDrawer() {
  const bd = document.createElement('div'); bd.className = 'backdrop dim';
  const d = document.createElement('div'); d.className = 'drawer';
  const dark = document.documentElement.dataset.theme === 'dark';
  d.innerHTML = `
    <div class="drawer-head">${avatarHtml(S.me, 'sm')}<div class="n">${esc(S.me.name)} ${stEmo(S.me)}</div><div class="e">ID: ${esc(S.me.publicId || '')} · ${lvl(S.me.level)[0]} ${esc(lvl(S.me.level)[1])}</div></div>
    <div class="drawer-list">
      <button data-a="profile">${ic('person')}${L('Мой профиль', 'Моя анкета')}</button>
      <button data-a="status">${ic('smile')}${L('Мой статус', 'Чем занят')}${S.me.statusEmoji ? `<span class="cnt" style="background:none;font-size:18px">${esc(S.me.statusEmoji)}</span>` : ''}</button>
      <button data-a="ach">${ic('trophy')}${L('Уровень и достижения', 'Авторитет')}<span class="cnt" style="background:var(--hover);color:var(--text)">${lvl(S.me.level)[0]} ${S.me.level || 1}</span></button>
      <button data-a="story">${ic('circle')}${L('Добавить историю', 'Выложить историю')}</button>
      <button data-a="friends">${ic('personAdd')}${L('Друзья', 'Пацаны')}${S.friends.incoming.length ? `<span class="cnt">${S.friends.incoming.length}</span>` : ''}</button>
      <button data-a="group">${ic('group')}${L('Создать группу', 'Собрать движ')}</button>
      <button data-a="channel">${ic('channel')}Создать канал</button>
      <button data-a="saved">${ic('bookmark')}${L('Избранное', 'Нычка')}</button>
      <button data-a="settings">${ic('settings')}Настройки</button>
      <button data-a="theme">${ic('moon')}<span style="flex:1;text-align:left">Ночной режим</span><span class="switch ${dark ? 'on' : ''}"></span></button>
    </div>
    <div class="drawer-foot">Н-Мс · версия 1.2${BUILD ? ` (сборка ${BUILD})` : ''}${settings.style === 'rayon' ? ' · стиль «Район»' : ''}</div>`;
  layer.append(bd, d);
  $$('.drawer-list button', d).forEach((b, i) => b.style.animationDelay = `${80 + i * 35}ms`);
  let closed = false;
  const close = (after) => {
    if (closed) return; closed = true;
    d.classList.add('closing'); bd.style.opacity = '0'; bd.style.transition = 'opacity .3s';
    setTimeout(() => { d.remove(); bd.remove(); after?.(); }, 280);
  };
  pushBack(() => close());
  bd.onclick = () => popBack();
  $$('[data-a]', d).forEach((b) => b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'theme') {
      settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; saveSettings();
      $('.switch', b).classList.toggle('on'); play('pop'); return;
    }
    const go = { profile: openSettings, settings: openSettings, group: () => openCreateGroup('group'), channel: () => openCreateGroup('channel'),
      friends: openFriends, status: openStatus, ach: openAchievements, story: addStory, saved: () => { const s = [...S.chats.values()].find((c) => c.type === 'saved'); if (s) openChat(s.id); } }[a];
    popBack(); setTimeout(go, 300);
  });
}

// ─────────── Модальные окна ───────────
function modal(title, bodyHtml, opts = {}) {
  const w = document.createElement('div'); w.className = 'modal-wrap';
  w.innerHTML = `<div class="modal" style="${opts.width ? `max-width:${opts.width}px` : ''}">
    <div class="modal-head">${opts.back ? `<button class="icon-btn" data-close>${ic('back')}</button>` : ''}<h3>${esc(title)}</h3>${opts.headRight || ''}<button class="icon-btn" data-close>${ic('close')}</button></div>
    <div class="modal-body">${bodyHtml}</div>${opts.foot ? `<div class="modal-foot">${opts.foot}</div>` : ''}</div>`;
  layer.append(w);
  let closed = false;
  const doClose = () => {
    if (closed) return; closed = true;
    w.classList.add('closing'); setTimeout(() => w.remove(), 200); opts.onClose?.();
  };
  pushBack(doClose);
  const close = () => { if (!closed) popBack(); };
  w.addEventListener('mousedown', (e) => { if (e.target === w) close(); });
  $$('[data-close]', w).forEach((b) => b.onclick = close);
  w.close = close;
  return w;
}
function confirmBox(text, okText = 'OK', danger = true) {
  return new Promise((res) => {
    let done = false;
    const w = modal('Н-Мс', `<p style="margin:4px 4px 8px;line-height:1.5">${esc(text)}</p>`, {
      foot: `<button class="btn secondary" data-no>Отмена</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(okText)}</button>`,
      onClose: () => { if (!done) res(false); },
    });
    $('[data-no]', w).onclick = () => w.close();
    $('[data-ok]', w).onclick = () => { done = true; res(true); w.close(); };
  });
}
function promptBox(title, label, value = '', type = 'text') {
  return new Promise((res) => {
    let done = false;
    const w = modal(title, `<div class="field"><input id="pb" type="${type}" placeholder=" " value="${esc(value)}"><label>${esc(label)}</label></div>`, {
      foot: `<button class="btn secondary" data-no>Отмена</button><button class="btn" data-ok>Готово</button>`,
      onClose: () => { if (!done) res(null); },
    });
    const inp = $('#pb', w); setTimeout(() => inp.focus(), 100);
    $('[data-no]', w).onclick = () => w.close();
    const ok = () => { done = true; res(inp.value); w.close(); };
    $('[data-ok]', w).onclick = ok; inp.onkeydown = (e) => e.key === 'Enter' && ok();
  });
}
function pickFile(accept) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept;
    i.onchange = () => res(i.files[0] || null); i.click();
  });
}
async function pickAvatar() {
  const f = await pickFile('image/*'); if (!f) return null;
  const blob = await resizeImage(f, 512);
  toast('Загрузка фото…');
  const r = await upload(blob, null, 'avatar.jpg');
  return r.url;
}
function resizeImage(file, max = 1600) {
  return new Promise((res) => {
    if (!/^image\/(jpeg|png|webp)/.test(file.type)) return res(file);
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      if (k === 1 && file.size < 1.5e6) { URL.revokeObjectURL(url); return res(file); }
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { URL.revokeObjectURL(url); res(b || file); }, 'image/jpeg', 0.86);
    };
    img.onerror = () => res(file);
    img.src = url;
  });
}

// ─────────── Настройки / профиль ───────────
function openSettings() {
  const w = modal('Настройки', '', { width: 460 });
  const body = $('.modal-body', w);
  const draw = () => {
    body.innerHTML = `
      <div class="profile-top">
        <div id="st-av" style="display:inline-block">${avatarHtml(S.me, 'lg').replace('class="avatar', 'class="avatar editable')}</div>
        <div class="pn">${esc(S.me.name)}</div><div class="ps online">в сети</div>
      </div>
      <div class="info-list">
        <button class="action-row" data-e="name">${ic('person')}<div class="grow"><div class="v">${esc(S.me.name)}</div><div class="k" style="color:var(--text-2);font-size:13px">Имя</div></div></button>
        <button class="action-row" data-e="username">${ic('at')}<div class="grow"><div class="v">${S.me.username ? '@' + esc(S.me.username) : 'Не задано'}</div><div class="k" style="color:var(--text-2);font-size:13px">Имя пользователя</div></div></button>
        <button class="action-row" data-e="bio">${ic('info')}<div class="grow"><div class="v">${esc(S.me.bio) || 'Расскажите о себе'}</div><div class="k" style="color:var(--text-2);font-size:13px">О себе</div></div></button>
        <button class="action-row" id="st-status">${ic('smile')}<div class="grow"><div class="v">${S.me.statusText || S.me.statusEmoji ? `${esc(S.me.statusEmoji || '')} ${esc(S.me.statusText || '')}` : 'Не задан'}</div><div class="k" style="color:var(--text-2);font-size:13px">Статус</div></div></button>
        <button class="action-row" id="st-lvl">${ic('trophy')}<div class="grow"><div class="v">${lvl(S.me.level)[0]} ${esc(lvl(S.me.level)[1])} · ${S.me.xp || 0} XP</div><div class="k" style="color:var(--text-2);font-size:13px">Уровень ${S.me.level || 1} — нажмите для достижений</div></div></button>
        <div class="info-row">${ic('mail')}<div><div class="v">${esc(S.me.email)}</div><div class="k">Почта</div></div></div>
        <button class="action-row" id="st-id">${ic('personAdd')}<div class="grow"><div class="v" style="letter-spacing:2px">${esc(S.me.publicId || '')}</div><div class="k" style="color:var(--text-2);font-size:13px">Мой ID — нажмите, чтобы скопировать</div></div></button>
      </div>
      <div class="section-title">Оформление</div>
      <div class="info-list">
        <div style="padding:14px 16px 6px;color:var(--text-2);font-size:13px">Стиль</div>
        <div class="seg" id="st-style">
          ${[['rayon', '🧱 Район'], ['classic', '💎 Классика']].map(([k, n]) => `<button data-sty="${k}" class="${settings.style === k ? 'on' : ''}">${n}</button>`).join('')}
        </div>
        <button class="action-row" data-s="slang">${ic('chat')}<span class="grow">Пацанский сленг</span><span class="switch ${settings.slang ? 'on' : ''}"></span></button>
        <div class="seg" style="margin-top:8px" id="st-theme">
          ${[['light', 'Светлая'], ['dark', 'Тёмная'], ['auto', 'Системная']].map(([k, n]) => `<button data-t="${k}" class="${settings.theme === k ? 'on' : ''}">${n}</button>`).join('')}
        </div>
        ${settings.style === 'classic' ? `<div style="padding:0 16px;color:var(--text-2);font-size:13px">Цвет оформления</div>
        <div class="colors">${ACCENTS.map(([a, b], i) => `<button data-c="${i}" class="${settings.accent === i ? 'on' : ''}" style="background:linear-gradient(135deg,${a},${b})"></button>`).join('')}</div>` : ''}
        <div style="padding:0 16px;color:var(--text-2);font-size:13px">Размер текста: <b id="fs-v">${settings.fontSize}</b></div>
        <input type="range" class="range" id="st-fs" min="13" max="20" step="0.5" value="${settings.fontSize}">
        <button class="action-row" data-s="tod">${ic('moon')}<div class="grow"><div>Тема по времени суток</div><div style="color:var(--text-2);font-size:13px">Утро, день, вечер и ночь — фон чата меняется сам</div></div><span class="switch ${settings.tod ? 'on' : ''}"></span></button>
        <button class="action-row" data-s="effects">${ic('smile')}<span class="grow">Эффекты и анимации</span><span class="switch ${settings.effects ? 'on' : ''}"></span></button>
        <button class="action-row" id="st-fx">${ic('play')}<span class="grow">Показать эффект</span><span style="font-size:20px">🎊</span></button>
      </div>
      <div class="section-title">Уведомления и звуки</div>
      <div class="info-list">
        <button class="action-row" data-s="sounds">${ic('volume')}<span class="grow">Звуки (ElevenLabs)</span><span class="switch ${settings.sounds ? 'on' : ''}"></span></button>
        <button class="action-row" id="st-listen">${ic('play')}<span class="grow">Послушать звуки</span></button>
        <button class="action-row" data-s="notify">${ic('bell')}<span class="grow">Уведомления</span><span class="switch ${settings.notify ? 'on' : ''}"></span></button>
        <button class="action-row" data-s="bgNotify">${ic('bell')}<div class="grow"><div>Когда приложение закрыто</div><div style="color:var(--text-2);font-size:13px">${L('Сообщения придут, даже если вы вышли', 'Маляву получишь, даже если свалил')}</div></div><span class="switch ${settings.bgNotify ? 'on' : ''}"></span></button>
        ${NP ? `<button class="action-row" id="st-batt">${ic('lock')}<div class="grow"><div>Работа в фоне</div><div style="color:var(--text-2);font-size:13px" id="batt-st">Проверяю…</div></div></button>` : ''}
        <button class="action-row" data-s="enterSend">${ic('send')}<span class="grow">Отправка по Enter</span><span class="switch ${settings.enterSend ? 'on' : ''}"></span></button>
      </div>
      <div class="section-title">Аккаунт</div>
      <div class="info-list">
        <button class="action-row" id="st-pin">${ic('lock')}<div class="grow"><div>${L('Код-пароль', 'Код от хаты')}</div><div style="color:var(--text-2);font-size:13px">${pinSet() ? 'Включён 🔒' : 'Выключен — защитите переписку кодом'}</div></div></button>
        <button class="action-row" id="st-upd">${ic('refresh')}<div class="grow"><div>Проверить обновления</div><div style="color:var(--text-2);font-size:13px">Версия 1.2${BUILD ? ` · сборка №${BUILD}` : ' · веб'}</div></div></button>
        <button class="action-row" id="st-pass">${ic('lock')}<span class="grow">Сменить пароль</span></button>
        <button class="action-row" id="st-out">${ic('logout')}<span class="grow">${L('Выйти', 'Свалить')}</span></button>
        <button class="action-row danger" id="st-del">${ic('delete')}<span class="grow">Удалить аккаунт</span></button>
      </div>`;
    $('#st-av').onclick = async () => {
      try { const url = await pickAvatar(); if (!url) return; S.me = await api('/api/me', { method: 'PATCH', body: { avatar: url } }); draw(); toast('Фото обновлено ✨'); }
      catch (e) { toast(e.message); }
    };
    $$('[data-e]', body).forEach((b) => b.onclick = async () => {
      const k = b.dataset.e;
      const labels = { name: ['Имя', 'Ваше имя'], username: ['Имя пользователя', 'Латиница, цифры, _ (от 4 символов)'], bio: ['О себе', 'Пара слов о себе'] };
      const v = await promptBox(labels[k][0], labels[k][1], S.me[k] || '');
      if (v === null) return;
      try { S.me = await api('/api/me', { method: 'PATCH', body: { [k]: v } }); draw(); } catch (e) { toast(e.message); }
    });
    $$('[data-t]', body).forEach((b) => b.onclick = (e) => withReveal(e, () => { settings.theme = b.dataset.t; saveSettings(); draw(); }));
    $$('[data-sty]', body).forEach((b) => b.onclick = (e) => { withReveal(e, () => { settings.style = b.dataset.sty; saveSettings(); draw(); refreshTexts(); }); play('welcome'); });
    $('#st-listen').onclick = () => { ['send', 'inchat', 'incoming', 'reaction', 'notify', 'friend', 'levelup', 'story'].forEach((n, i) => setTimeout(() => play(n), i * 900)); };
    $('#st-fx').onclick = (e) => { const all = NMSFx.LIST.map((x) => x[0]); fx(all[(Number(e.currentTarget.dataset.i || 0)) % all.length]); e.currentTarget.dataset.i = Number(e.currentTarget.dataset.i || 0) + 1; };
    $('#st-batt')?.addEventListener('click', () => NP.requestBattery().catch(() => {}));
    if (NP) NP.batteryStatus().then((r) => { const el = $('#batt-st'); if (el) el.textContent = r.ignoring ? 'Разрешено ✅' : 'Нажмите, чтобы уведомления не задерживались'; }).catch(() => {});
    $('#st-id').onclick = () => copyId();
    $('#st-status').onclick = () => { w.close(); setTimeout(openStatus, 250); };
    $('#st-lvl').onclick = () => { w.close(); setTimeout(openAchievements, 250); };
    $('#st-pin').onclick = () => { setupPin(); setTimeout(draw, 400); };
    $('#st-upd').onclick = () => checkUpdate(true);
    $$('[data-c]', body).forEach((b) => b.onclick = () => { settings.accent = Number(b.dataset.c); saveSettings(); play('pop'); draw(); });
    $('#st-fs').oninput = (e) => { settings.fontSize = Number(e.target.value); $('#fs-v').textContent = settings.fontSize; saveSettings(); };
    $$('[data-s]', body).forEach((b) => b.onclick = () => {
      const k = b.dataset.s; settings[k] = !settings[k]; saveSettings(); $('.switch', b).classList.toggle('on', settings[k]);
      if (k === 'sounds' && settings.sounds) play('incoming');
      if (k === 'notify' || k === 'bgNotify') { if (settings.notify) requestNotify(true).then(setupPush); else disablePush(); }
      if (k === 'effects' && settings.effects) fx('confetti');
      if (k === 'tod') applyTod();
      if (k === 'slang') { draw(); refreshTexts(); }
    });
    $('#st-pass').onclick = async () => {
      const o = await promptBox('Смена пароля', 'Текущий пароль', '', 'password'); if (o === null) return;
      const n = await promptBox('Смена пароля', 'Новый пароль (от 6 символов)', '', 'password'); if (n === null) return;
      try { await api('/api/me/password', { body: { oldPassword: o, newPassword: n } }); toast('Пароль изменён'); } catch (e) { toast(e.message); }
    };
    $('#st-out').onclick = async () => { if (await confirmBox(L('Выйти из аккаунта?', 'Уже сваливаешь?'), L('Выйти', 'Свалить'))) logout(); };
    $('#st-del').onclick = async () => {
      const p = await promptBox('Удаление аккаунта', 'Введите пароль для подтверждения', '', 'password'); if (!p) return;
      if (!await confirmBox('Аккаунт будет удалён навсегда. Продолжить?', 'Удалить')) return;
      try { await api('/api/me', { method: 'DELETE', body: { password: p } }); logout(true); } catch (e) { toast(e.message); }
    };
  };
  draw();
}

// ─────────── Контакты / новый чат ───────────
function userRow(u, extra = '') {
  return `<div class="user-pick" data-u="${u.id}">${avatarHtml(u, 'sm', u.online)}<div class="info"><div class="n">${esc(u.name)}</div>
    <div class="s ${u.online ? 'online' : ''}">${u.role && u.role !== 'member' ? `<span class="role">${u.role === 'owner' ? 'владелец' : 'админ'}</span> · ` : ''}${esc(u.username ? '@' + u.username : lastSeen(u))}</div></div>${extra}</div>`;
}
function knownUsers() {
  const m = new Map();
  for (const c of S.chats.values()) if (c.type === 'private' && c.peer) m.set(c.peer.id, c.peer);
  return m;
}
async function openContacts() {
  const w = modal(L('Новое сообщение', 'Подвалить к своему'), `
    <button class="action-row" id="ct-friends" style="color:var(--accent);border-radius:12px;margin-bottom:8px">${ic('personAdd')}<span class="grow">${L('Добавить друга по ID', 'Добавить пацана по ID')}</span></button>
    <label class="search" style="margin-bottom:12px">${ic('search', 20)}<input id="ct-q" placeholder="Имя, @юзернейм, почта или ID"></label>
    <div id="ct-list"></div>`);
  const list = $('#ct-list', w);
  $('#ct-friends', w).onclick = () => { w.close(); setTimeout(openFriends, 250); };
  let contacts = S.friends.friends;
  try { await loadFriends(); contacts = S.friends.friends; } catch { /* ignore */ }
  const base = new Map([...knownUsers(), ...contacts.map((u) => [u.id, u])]);
  const draw = (users, title) => {
    list.innerHTML = (title ? `<div class="section-title">${title}</div>` : '') + (users.length ? users.map((u) => userRow(u)).join('')
      : '<div class="empty"><div class="big">👋</div>Найдите друзей по имени,<br>@юзернейму или почте</div>');
    $$('[data-u]', list).forEach((x, i) => { x.style.animationDelay = `${i * 25}ms`; x.onclick = () => { w.close(); setTimeout(() => openPrivate(Number(x.dataset.u)), 220); }; });
  };
  draw([...base.values()], base.size ? L('Друзья и недавние', 'Свои и недавние') : '');
  let t;
  $('#ct-q', w).oninput = (e) => {
    clearTimeout(t); const q = e.target.value.trim();
    if (q.length < 2) return draw([...base.values()], base.size ? L('Друзья и недавние', 'Свои и недавние') : '');
    t = setTimeout(async () => { try { draw(await api(`/api/users/search?q=${encodeURIComponent(q)}`), 'Результаты поиска'); } catch { /* ignore */ } }, 250);
  };
  setTimeout(() => $('#ct-q', w)?.focus(), 150);
}

async function openPrivate(userId) {
  try {
    const c = await api('/api/chats/private', { body: { userId } });
    S.chats.set(c.id, c);
    $('#search').value = ''; S.query = ''; S.globalResults = [];
    renderChatList(); openChat(c.id);
  } catch (e) { toast(e.message); }
}

function openCreateGroup(type) {
  const selected = new Map();
  const isCh = type === 'channel';
  const w = modal(isCh ? 'Новый канал' : 'Новая группа', `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
      <div id="g-av" style="cursor:pointer"><div class="avatar c5">${ic('image', 26)}</div></div>
      <div class="field" style="flex:1;margin:0"><input id="g-title" placeholder=" " maxlength="64"><label>${isCh ? 'Название канала' : 'Название группы'}</label></div>
    </div>
    ${isCh ? '<div class="field"><input id="g-desc" placeholder=" " maxlength="255"><label>Описание (необязательно)</label></div>' : ''}
    <div class="section-title" style="padding-left:2px">${isCh ? 'Пригласить подписчиков' : 'Участники'}</div>
    <div class="chips" id="g-chips"></div>
    <label class="search" style="margin-bottom:8px">${ic('search', 20)}<input id="g-q" placeholder="Поиск людей"></label>
    <div id="g-list"></div>`, { foot: `<button class="btn" id="g-create">${isCh ? 'Создать канал' : 'Создать группу'}</button>` });
  let avatar = null;
  $('#g-av', w).onclick = async () => { try { avatar = await pickAvatar(); if (avatar) $('#g-av', w).innerHTML = `<div class="avatar" style="background-image:url('${esc(src(avatar))}')"></div>`; } catch (e) { toast(e.message); } };
  const list = $('#g-list', w);
  let shown = [...knownUsers().values()];
  const draw = () => {
    $('#g-chips', w).innerHTML = [...selected.values()].map((u) => `<span class="chip" data-r="${u.id}">${avatarHtml(u, 'xs')}${esc(u.name)}</span>`).join('');
    $$('[data-r]', w).forEach((c) => c.onclick = () => { selected.delete(Number(c.dataset.r)); draw(); });
    list.innerHTML = shown.map((u) => userRow(u, `<span class="check ${selected.has(u.id) ? 'on' : ''}">${ic('check', 16)}</span>`)).join('')
      || '<div class="empty" style="padding:20px">Найдите людей через поиск</div>';
    $$('[data-u]', list).forEach((x) => x.onclick = () => {
      const u = shown.find((y) => y.id === Number(x.dataset.u));
      selected.has(u.id) ? selected.delete(u.id) : selected.set(u.id, u); draw();
    });
  };
  draw();
  let t;
  $('#g-q', w).oninput = (e) => {
    clearTimeout(t); const q = e.target.value.trim();
    if (q.length < 2) { shown = [...knownUsers().values()]; return draw(); }
    t = setTimeout(async () => { try { shown = await api(`/api/users/search?q=${encodeURIComponent(q)}`); draw(); } catch { /* ignore */ } }, 250);
  };
  $('#g-create', w).onclick = async () => {
    const title = $('#g-title', w).value.trim();
    if (!title) { $('#g-title', w).focus(); return toast('Введите название'); }
    try {
      const c = await api('/api/chats/group', { body: { type, title, avatar, description: $('#g-desc', w)?.value || '', memberIds: [...selected.keys()] } });
      S.chats.set(c.id, c); w.close(); setTimeout(() => openChat(c.id), 250); play('welcome');
    } catch (e) { toast(e.message); }
  };
  setTimeout(() => $('#g-title', w)?.focus(), 150);
}

// ─────────── Друзья и ID ───────────
async function loadFriends() {
  try { S.friends = await api('/api/friends'); updateFriendBadge(); } catch { /* ignore */ }
}
function updateFriendBadge() {
  const b = $('#menu-badge'); if (!b) return;
  const n = S.friends.incoming.length;
  b.innerHTML = n ? `<span class="dot-badge">${n}</span>` : '';
}
function copyId() {
  navigator.clipboard?.writeText(S.me.publicId).then(() => toast(`ID ${S.me.publicId} скопирован`), () => toast(`Ваш ID: ${S.me.publicId}`));
}
async function shareId() {
  const text = L(`Добавляй меня в Н-Мс! Мой ID: ${S.me.publicId}`, `Айда в Н-Мс! Мой ID: ${S.me.publicId}`);
  if (navigator.share) { try { await navigator.share({ title: 'Н-Мс', text }); return; } catch { /* отменено */ } }
  navigator.clipboard?.writeText(text); toast('Приглашение скопировано');
}
function refreshTexts() {
  if (!$('#layout')) return;
  $('#search').placeholder = L('Поиск', 'Пробить по базе');
  renderFolders(); renderChatList();
  if (S.current) { renderChatHead(); renderComposer(); renderMessages(); } else renderMainEmpty();
}

function openFriends() {
  const w = modal(L('Друзья', 'Пацаны'), '', { onClose: () => { window.__friendsRedraw = null; } });
  const body = $('.modal-body', w);
  let found = null;
  const draw = () => {
    const f = S.friends;
    body.innerHTML = `
      <div class="id-card">
        <div class="id-lbl">${L('Ваш ID в Н-Мс', 'Твой номер на районе')}</div>
        <div class="id-num">${esc(S.me.publicId || '------')}</div>
        <div class="id-actions"><button id="fr-copy">${ic('copy', 18)}Копировать</button><button id="fr-share">${ic('forward', 18)}Поделиться</button></div>
      </div>
      <form class="add-id" id="fr-form">
        <div class="field"><input id="fr-id" inputmode="numeric" maxlength="9" placeholder=" " autocomplete="off"><label>${L('ID друга (6 цифр)', 'ID пацана (6 цифр)')}</label></div>
        <button class="btn" id="fr-find">${L('Найти', 'Пробить')}</button>
      </form>
      <div id="fr-found"></div>
      ${f.incoming.length ? `<div class="section-title">${L('Заявки в друзья', 'Хотят в свои')} · ${f.incoming.length}</div>
        <div class="info-list" style="padding:4px">${f.incoming.map((u) => userRow(u, `<div class="req-btns"><button data-acc="${u.id}">Принять</button><button class="no" data-dec="${u.id}">✕</button></div>`)).join('')}</div>` : ''}
      <div class="section-title">${L('Мои друзья', 'Мои пацаны')} · ${f.friends.length}</div>
      <div class="info-list" style="padding:4px" id="fr-list">${f.friends.length ? f.friends.map((u) => userRow(u, `<span class="id-tag">${esc(u.publicId)}</span>`)).join('')
        : `<div class="empty" style="padding:24px">${L('Пока никого. Отправьте свой ID другу или добавьте его по ID ☝️', 'Пока никого. Кинь свой ID своим или пробей чужой ☝️')}</div>`}</div>
      ${f.outgoing.length ? `<div class="section-title">Отправленные заявки</div>
        <div class="info-list" style="padding:4px">${f.outgoing.map((u) => userRow(u, `<div class="req-btns"><button class="no" data-dec="${u.id}">Отменить</button></div>`)).join('')}</div>` : ''}`;
    $('#fr-copy', body).onclick = copyId;
    $('#fr-share', body).onclick = shareId;
    const inp = $('#fr-id', body);
    inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); };
    $('#fr-form', body).onsubmit = async (e) => {
      e.preventDefault();
      const id = inp.value.trim();
      if (id.length !== 6) { toast('ID — это 6 цифр'); return; }
      try { found = await api(`/api/users/by-id/${id}`); drawFound(); }
      catch (ex) { found = null; $('#fr-found', body).innerHTML = `<div class="empty" style="padding:10px 0 18px">😕 ${esc(ex.message)}</div>`; }
    };
    const drawFound = () => {
      const el = $('#fr-found', body); if (!found) { el.innerHTML = ''; return; }
      const btn = { me: '<span class="id-tag">это вы</span>', friend: `<div class="req-btns"><button data-chat="${found.id}">Написать</button></div>`,
        outgoing: `<div class="req-btns"><button class="no" disabled>Заявка ушла</button><button data-chat="${found.id}">Написать</button></div>`,
        incoming: `<div class="req-btns"><button data-acc="${found.id}">Принять</button></div>`,
        none: `<div class="req-btns"><button data-add="${found.id}">${L('Добавить', 'В пацаны')}</button><button class="no" data-chat="${found.id}">Написать</button></div>` }[found.relation];
      el.innerHTML = `<div class="info-list" style="padding:4px;margin-top:-4px">${userRow(found, btn)}</div>`;
      bind(el);
    };
    const bind = (root) => {
      $$('[data-acc]', root).forEach((b) => b.onclick = async (e) => {
        e.stopPropagation();
        try { await api(`/api/friends/${b.dataset.acc}/accept`, { method: 'POST' }); play('welcome'); toast(L('Теперь вы друзья 🤝', 'Теперь вы свои 🤝')); if (found) found.relation = 'friend'; await loadFriends(); draw(); drawFound(); } catch (ex) { toast(ex.message); }
      });
      $$('[data-dec]', root).forEach((b) => b.onclick = async (e) => {
        e.stopPropagation();
        try { await api(`/api/friends/${b.dataset.dec}/decline`, { method: 'POST' }); await loadFriends(); draw(); } catch (ex) { toast(ex.message); }
      });
      $$('[data-add]', root).forEach((b) => b.onclick = async (e) => {
        e.stopPropagation();
        try { const r = await api('/api/friends/request', { body: { userId: Number(b.dataset.add) } }); play('send'); found.relation = r.status; toast(r.status === 'friend' ? L('Теперь вы друзья 🤝', 'Теперь вы свои 🤝') : 'Заявка отправлена 📨'); await loadFriends(); draw(); drawFound(); } catch (ex) { toast(ex.message); }
      });
      $$('[data-chat]', root).forEach((b) => b.onclick = (e) => { e.stopPropagation(); const id = Number(b.dataset.chat); w.close(); setTimeout(() => openPrivate(id), 250); });
      $$('#fr-list [data-u]', root).forEach((x) => x.onclick = () => { const id = Number(x.dataset.u); w.close(); setTimeout(() => openPrivate(id), 250); });
    };
    bind(body);
    drawFound();
  };
  window.__friendsRedraw = draw;
  draw();
  loadFriends().then(() => window.__friendsRedraw && draw());
}

// ═══════════════════════ ЧАТ ═══════════════════════
function renderMainEmpty() {
  $('#main').innerHTML = `<div class="chat-area"><div class="chat-bg"></div>
    <div class="no-chat"><div class="card"><div class="logo-big"><span>Н</span></div>
    <div style="font-size:18px;font-weight:700;margin-bottom:6px" class="hand">${L('Добро пожаловать в Н-Мс!', 'Здорово, пацаны и девчата!')}</div>
    <div style="opacity:.85">${L('Выберите чат слева или начните новый', 'Выбирай, с кем базарить, или добавь своих по ID')}</div></div></div></div>`;
}

function closeChat() {
  if (S.current) saveDraft();
  S.current = null; S.reply = null; S.edit = null;
  $('#layout')?.classList.remove('chat-open');
  renderChatList();
  setTimeout(() => { if (!S.current) renderMainEmpty(); }, 450);
}

async function openChat(id) {
  const c = S.chats.get(id); if (!c) return;
  if (S.current === id) { $('#layout').classList.add('chat-open'); return; }
  const wasOpen = !!S.current;
  if (S.current) saveDraft();
  S.current = id; S.reply = null; S.edit = null;
  if (!wasOpen) pushBack(() => closeChat());
  renderChatList();
  const main = $('#main');
  main.innerHTML = `
    <div class="chat-area" id="chat-area">
      <div class="chat-bg"></div>
      <header class="chat-head" id="chat-head"></header>
      <div id="pinned-slot"></div>
      <div class="messages" id="messages"><div class="messages-inner" id="msgs"></div><div class="messages-inner typing-wrap" id="typing-row"></div></div>
      <button class="scroll-down hide" id="scroll-down">${ic('down')}</button>
      <div class="composer-wrap" id="composer-wrap"></div>
    </div>`;
  requestAnimationFrame(() => $('#layout').classList.add('chat-open'));
  applyWall();
  renderChatHead(); renderComposer();
  const box = $('#messages');
  box.onscroll = onMessagesScroll;
  $('#scroll-down').onclick = () => scrollBottom(true);
  if (c.type === 'group' || c.type === 'channel') loadMembers(id);
  if (!S.msgs.has(id)) {
    $('#msgs').innerHTML = `<div class="skel-list">${[62, 40, 75, 52, 34, 68, 46].map((w, i) => `<div class="skel ${i % 3 === 1 ? 'out' : ''}" style="width:${w}%;animation-delay:${i * 60}ms"></div>`).join('')}</div>`;
    try {
      const list = await api(`/api/chats/${id}/messages?limit=50`);
      S.msgs.set(id, list); S.hasMore.set(id, list.length === 50);
    } catch (e) { toast(e.message); return; }
  }
  if (S.current !== id) return;
  S.unreadMark = c.unread ? c.lastReadId : null;
  if (isBotChat(c) && !localStorage.getItem('nms_bot_hello')) { localStorage.setItem('nms_bot_hello', '1'); setTimeout(() => { play('bothello'); fx('stars'); }, 400); }
  renderMessages({ initial: true });
  renderTyping();
  // эффект из непрочитанного сообщения проигрываем при входе в чат
  if (S.unreadMark !== null) {
    const fm = [...S.msgs.get(id)].reverse().find((m) => m.effect && m.id > S.unreadMark && m.userId !== S.me.id);
    if (fm) setTimeout(() => fx(fm.effect), 350);
  }
  markRead();
}

async function loadMembers(id) {
  try {
    const list = await api(`/api/chats/${id}/members`);
    S.members.set(id, list); list.forEach((u) => S.users.set(u.id, u));
    if (S.current === id) { renderChatHead(); renderMessages(); }
  } catch { /* ignore */ }
}

function chatStatus(c) {
  const tt = typingText(c.id);
  if (tt) return { text: tt, cls: 'typing', dots: true };
  if (c.type === 'saved') return { text: L('ваши заметки', 'твоя заначка'), cls: '' };
  if (c.type === 'private') {
    if (c.blocked) return { text: 'заблокирован', cls: '' };
    if (c.peer?.bot) {
      const bs = S.botStatus.get(c.id);
      if (bs) return { text: BOT_STATUS[bs] || 'думает', cls: 'typing', dots: true };
      return { text: L('ИИ-ассистент · всегда на связи', 'ИИ · всегда на районе'), cls: 'online' };
    }
    return { text: lastSeen(c.peer) + (c.peer?.statusText ? ` · ${c.peer.statusEmoji || ''} ${c.peer.statusText}` : ''), cls: c.peer?.online ? 'online' : '' };
  }
  const n = c.membersCount;
  const on = (S.members.get(c.id) || []).filter((u) => u.online).length;
  const base = c.type === 'channel' ? `${n} ${plural(n, 'подписчик', 'подписчика', 'подписчиков')}` : `${n} ${plural(n, 'участник', 'участника', 'участников')}`;
  return { text: base + (on > 1 && c.type === 'group' ? `, ${on} в сети` : ''), cls: '' };
}

function renderChatHead() {
  const c = S.chats.get(S.current); const h = $('#chat-head'); if (!c || !h) return;
  const st = chatStatus(c);
  h.innerHTML = `
    <button class="icon-btn back-btn" id="back-btn">${ic('back')}</button>
    <div class="who" id="who">${avatarHtml(chatAvatarObj(c), 'sm', c.type === 'private' && c.peer?.online)}
      <div style="min-width:0"><div class="title">${esc(chatTitle(c))}${c.type === 'private' ? stEmo(c.peer) : ''}${c.ttl ? `<span class="ttl-chip">${ic('timer', 13)}${ttlShort(c.ttl)}</span>` : ''}</div>
      <div class="status ${st.cls}">${esc(st.text)}${st.dots ? '<span class="dots"><i></i><i></i><i></i></span>' : ''}</div></div></div>
    ${c.type === 'private' && c.peer && !c.peer.bot && !c.blocked ? `<button class="icon-btn h-call" id="h-call" title="Звонок">${ic('phone')}</button><button class="icon-btn h-call" id="h-video" title="Видеозвонок">${ic('videocam')}</button>` : ''}
    <button class="icon-btn" id="h-search" title="Поиск">${ic('search')}</button>
    <button class="icon-btn" id="h-more" title="Ещё">${ic('more')}</button>`;
  $('#back-btn').onclick = () => popBack();
  $('#who').onclick = () => openChatInfo(c.id);
  $('#h-search').onclick = () => openChatSearch(c.id);
  $('#h-call')?.addEventListener('click', () => startCall(c.id, false));
  $('#h-video')?.addEventListener('click', () => startCall(c.id, true));
  $('#h-more').onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const items = [['Информация', 'info', () => openChatInfo(c.id)]];
    if (c.type !== 'saved') items.push([c.muted ? 'Включить звук' : 'Без звука', c.muted ? 'bell' : 'bellOff', () => patchChat(c.id, { muted: !c.muted })]);
    items.push(['Медиа', 'image', () => openChatInfo(c.id)]);
    if (c.type === 'private' && c.peer && !c.peer.bot) { items.push(['Аудиозвонок', 'phone', () => startCall(c.id, false)]); items.push(['Видеозвонок', 'videocam', () => startCall(c.id, true)]); }
    if (c.type !== 'saved' && !isBotChat(c) && (c.type === 'private' || c.role !== 'member')) items.push([L('Исчезающие сообщения', 'Самоуничтожение'), 'timer', () => openTtl(c.id)]);
    items.push(['Обои', 'palette', () => openWallpapers(c.id)]);
    if (!isBotChat(c) && c.type !== 'saved') items.push([L('Краткий пересказ (Санёк)', 'Санёк, чё было?'), 'notes', () => summarizeChat(c.id)]);
    if (c.type === 'private' && c.peer) items.push([c.blocked ? 'Разблокировать' : 'Заблокировать', 'block', () => toggleBlock(c.peer.id, !c.blocked), !c.blocked]);
    if (c.type !== 'saved') items.push([c.type === 'private' ? 'Удалить чат' : 'Покинуть', 'delete', () => leaveChat(c.id), true]);
    showMenu(items, r.right - 230, r.bottom);
  };
  // закреплённое
  const slot = $('#pinned-slot');
  if (c.pinnedMessage && !c.pinnedMessage.deleted) {
    const pm = c.pinnedMessage;
    if (slot.dataset.pid !== String(pm.id)) {
      slot.dataset.pid = pm.id;
      slot.innerHTML = `<div class="pinned-bar"><div class="line"></div><div style="flex:1;min-width:0"><div class="t">Закреплённое сообщение</div><div class="p">${esc(previewText(pm))}</div></div>
        <button class="icon-btn" id="unpin" style="width:34px;height:34px">${ic('close', 18)}</button></div>`;
      $('.pinned-bar', slot).onclick = (e) => { if (!e.target.closest('#unpin')) jumpTo(pm.id); };
      $('#unpin').onclick = () => S.socket.emit('message:pin', { id: pm.id, pin: false }, (r) => !r.ok && toast(r.error));
    }
  } else { slot.innerHTML = ''; slot.dataset.pid = ''; }
}

async function toggleBlock(uid, blocked) {
  if (blocked && !await confirmBox('Заблокировать пользователя? Он не сможет писать вам.', 'Заблокировать')) return;
  try {
    await api(`/api/blocks/${uid}`, { body: { blocked } });
    toast(blocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован');
  } catch (e) { toast(e.message); }
}

// ─────────── Сообщения ───────────
function authorOf(m) {
  if (!m.userId) return { name: 'Удалённый аккаунт', id: 0 };
  if (m.userId === S.me.id) return S.me;
  const c = S.chats.get(m.chatId);
  if (c?.type === 'private' && c.peer?.id === m.userId) return c.peer;
  const u = S.users.get(m.userId);
  if (!u) fetchUser(m.userId);
  return u || { name: '…', id: m.userId };
}
const pendingUsers = new Set();
async function fetchUser(id) {
  if (pendingUsers.has(id)) return; pendingUsers.add(id);
  try { S.users.set(id, await api(`/api/users/${id}`)); if (S.current) renderMessages(); } catch { /* ignore */ }
}

const NAME_COLORS = ['#ff6b6b', '#f7a93b', '#a77bff', '#44c767', '#2bb6cf', '#4a9dff', '#ea5ba3', '#ef7a37'];

function messageHtml(m, prev, next, c, animate) {
  if (m.type === 'system') return `<div class="sys-msg">${esc(m.text)}</div>`;
  const out = m.userId === S.me.id && c.type !== 'channel';
  const isChannel = c.type === 'channel';
  const grouped = (a, b) => a && b && a.type !== 'system' && b.type !== 'system' && a.userId === b.userId && Math.abs(a.createdAt - b.createdAt) < 5 * 60e3 && sameDay(a.createdAt, b.createdAt);
  const first = !grouped(prev, m); const last = !grouped(m, next);
  const showAuthor = c.type === 'group' && !out && first;
  const showAvatar = c.type === 'group' && !out;
  const au = authorOf(m);
  let cls = 'bubble'; let inner = '';
  if (showAuthor) inner += `<div class="author" style="color:${NAME_COLORS[(au.color ?? au.id) % 8]}">${esc(au.name)}</div>`;
  if (m.forwardedFrom) inner += `<div class="fwd">${ic('forward', 14)}Переслано от <b>${esc(m.forwardedFrom)}</b></div>`;
  if (m.replyTo) inner += `<div class="reply-quote" data-jump="${m.replyTo.id}"><div class="rq-body"><div class="rq-name">${esc(m.replyTo.author || 'Сообщение')}</div><div class="rq-text">${esc(previewText(m.replyTo))}</div></div></div>`;
  const status = !out ? '' : m.pending ? ic('clock', 15, 'clock') : ic(c.othersReadId >= m.id || c.type === 'saved' ? 'checks' : 'check', 16, c.othersReadId >= m.id ? 'read' : '');
  const fxBtn = m.effect && !m.deleted ? `<button class="fx-replay" data-fx="${esc(m.effect)}" title="Повторить эффект">✨</button>` : '';
  const sayBtn = au.bot && m.type === 'text' && !m.deleted ? `<button class="say-btn" data-say="${m.id}" title="Прочитать вслух">${ic('volume', 15)}</button>` : '';
  const ttlIc = m.expiresAt && !m.deleted ? `<span class="ttl-ic" title="Исчезнет">${ic('timer', 12)}</span>` : '';
  const meta = (over) => `<span class="meta ${over ? 'over' : ''}">${sayBtn}${ttlIc}${fxBtn}${m.editedAt && !m.deleted ? '<span class="edited">изм.</span>' : ''}${hm(m.createdAt)}${status}</span>`;
  if (m.deleted) { cls += ' deleted'; inner += `<span class="text">🗑 Сообщение удалено</span>${meta()}`; }
  else if (m.type === 'image' || m.type === 'video') {
    cls += ' media';
    const media = m.type === 'image'
      ? `<img class="photo" src="${esc(src(m.fileUrl))}" data-view="${esc(m.fileUrl)}" loading="lazy" alt="">`
      : `<video class="photo" src="${esc(src(m.fileUrl))}" controls preload="metadata" playsinline></video>`;
    inner += `<div style="position:relative">${media}${m.progress !== undefined ? `<div class="upload-progress">${ring(m.progress)}</div>` : ''}${m.text ? '' : meta(true)}</div>`;
    if (m.text) inner += `<div class="text">${formatText(m.text)}${meta()}</div>`;
  } else if (m.type === 'file') {
    inner += `<a class="file-box" href="${esc(src(m.fileUrl))}" target="_blank" download="${esc(m.fileName || 'file')}"><span class="file-ic">${m.progress !== undefined ? ring(m.progress) : ic('download', 24)}</span>
      <span style="min-width:0"><div class="fn">${esc(m.fileName || 'Файл')}</div><div class="fs">${fmtSize(m.fileSize)}</div></span></a>`;
    if (m.text) inner += `<div class="text">${formatText(m.text)}</div>`;
    inner += meta();
  } else if (m.type === 'voice') {
    const bars = waveBars(m.fileUrl || m.id);
    const playing = player.id === m.id;
    const pr = playing && player.audio.duration ? player.audio.currentTime / player.audio.duration : 0;
    inner += `<div class="voice" data-voice="${m.id}"><button class="play">${ic(playing && !player.audio.paused ? 'pause' : 'play', 24)}</button>
      <div style="flex:1"><div class="wave">${bars.map((h, i) => `<i style="height:${h}px" class="${i / bars.length < pr ? 'on' : ''}"></i>`).join('')}</div>
      <div class="dur">${fmtDur(playing ? player.audio.currentTime : m.duration)}</div></div></div>${meta()}`;
  } else if (m.type === 'poll') {
    cls += ' poll-b';
    inner += pollHtml(m) + meta();
  } else if (m.type === 'circle') {
    cls += ' circle-b';
    inner += `${circleHtml(m)}<div style="text-align:${out ? 'right' : 'left'}">${meta()}</div>`;
  } else if (m.type === 'call') {
    cls += ' call-b';
    inner += callMsgHtml(m);
  } else if (m.type === 'sticker') {
    cls += ' sticker-b';
    inner += `<div class="sticker">${esc(m.text)}</div><div style="text-align:${out ? 'right' : 'left'}">${meta()}</div>`;
  } else {
    if (isEmojiOnly(m.text)) cls += ' big-emoji';
    inner += `<span class="text">${formatText(m.text)}</span>${meta()}`;
    if (S.translations.has(m.id)) inner += `<div class="tr-text">${ic('translate', 14)} ${formatText(S.translations.get(m.id))}</div>`;
  }
  if (m.reactions?.length) {
    const g = {};
    m.reactions.forEach((r) => { g[r.emoji] = g[r.emoji] || { n: 0, mine: false }; g[r.emoji].n++; if (r.user_id === S.me.id) g[r.emoji].mine = true; });
    inner += `<div class="reactions">${Object.entries(g).map(([e, v]) => `<button class="reaction ${v.mine ? 'mine' : ''} ${S.reactAnim && S.reactAnim.id === m.id && S.reactAnim.emoji === e ? 'pop' : ''}" data-react="${esc(e)}">${e}<span>${v.n}</span></button>`).join('')}</div>`;
  }
  const av = showAvatar ? `<div class="avatar-slot">${last ? avatarHtml(au, 'sm') : ''}</div>` : '';
  return `<div class="msg-row ${out ? 'out' : 'in'} ${first ? 'first' : ''} ${last ? 'last' : ''} ${animate ? 'anim' : ''}" data-id="${m.id}">${av}<div class="${cls}">${inner}</div></div>`;
}
function ring(p) {
  const C = 2 * Math.PI * 20;
  return `<svg class="ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg>`;
}

function isAtBottom() { const b = $('#messages'); return !b || b.scrollHeight - b.scrollTop - b.clientHeight < 120; }
function scrollBottom(smooth) {
  const b = $('#messages'); if (!b) return;
  b.scrollTo({ top: b.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

function renderMessages(opts = {}) {
  const id = S.current; const c = S.chats.get(id); const box = $('#messages'); const el = $('#msgs');
  if (!c || !el || !S.msgs.has(id)) return;
  const list = S.msgs.get(id);
  const atBottom = isAtBottom();
  const prevH = box.scrollHeight; const prevTop = box.scrollTop;
  let html = '';
  if (!list.length) {
    html = `<div class="no-chat" style="padding-top:12vh"><div class="card"><div style="font-size:64px;margin-bottom:8px">${c.type === 'saved' ? '📌' : '👋'}</div>
      <div style="font-weight:700;margin-bottom:4px">${c.type === 'saved' ? 'Избранное' : 'Здесь пока нет сообщений'}</div>
      <div style="opacity:.85;font-size:14px">${c.type === 'saved' ? 'Пересылайте сюда сообщения и храните заметки' : 'Отправьте сообщение или стикер'}</div>
      ${c.type === 'private' ? `<button class="btn" id="say-hi" style="margin-top:14px">👋 ${L('Помахать', 'Поздороваться')}</button>` : ''}</div></div>`;
  }
  if (isBotChat(c)) html = `<div class="bot-banner"><span>🕐</span><div>${L('Переписка с Саньком удаляется через сутки. Важное он запоминает навсегда.', 'Базар с Саньком стирается через сутки. Важное он запоминает навсегда.')} <button class="link" id="bot-mem">Что он помнит?</button></div></div>` + (list.length ? '' : html);
  let lastDay = null;
  list.forEach((m, i) => {
    if (!sameDay(m.createdAt, lastDay || 0)) { html += `<div class="date-chip">${dayLabel(m.createdAt)}</div>`; lastDay = m.createdAt; }
    if (S.unreadMark !== null && S.unreadMark !== undefined && m.id > S.unreadMark && m.userId !== S.me.id && (i === 0 || list[i - 1].id <= S.unreadMark) && m.type !== 'system') {
      html += '<div class="unread-sep" id="unread-sep">Непрочитанные сообщения</div>';
    }
    html += messageHtml(m, list[i - 1], list[i + 1], c, opts.animateId === m.id);
  });
  el.innerHTML = html;
  S.reactAnim = null;
  $('#bot-mem')?.addEventListener('click', openBotMemory);
  $('#say-hi')?.addEventListener('click', () => sendMessage({ type: 'sticker', text: '👋' }));
  bindMessages(el);
  if (opts.initial) {
    const sep = $('#unread-sep');
    if (sep) sep.scrollIntoView({ block: 'center' }); else scrollBottom();
  } else if (opts.prepend) box.scrollTop = box.scrollHeight - prevH + prevTop;
  else if (opts.forceBottom || atBottom) scrollBottom(opts.smooth);
  else box.scrollTop = prevTop;
  updateScrollBtn();
}

function bindMessages(el) {
  $$('.msg-row', el).forEach((row) => {
    const id = row.dataset.id;
    const bubble = $('.bubble', row);
    bubble.oncontextmenu = (e) => { e.preventDefault(); messageMenu(id, e.clientX, e.clientY); };
    longPress(bubble, (e) => messageMenu(id, e.clientX, e.clientY));
    bubble.ondblclick = (e) => {
      if (e.target.closest('a,button,video')) return;
      if (settings.effects && window.NMSFx) NMSFx.burst(e.clientX, e.clientY, '❤️', 10);
      react(id, '❤️', true);
    };
    if (bubble.classList.contains('big-emoji') || bubble.classList.contains('sticker-b')) {
      bubble.onclick = (e) => {
        if (e.target.closest('button')) return;
        const t = ($('.sticker', bubble) || $('.text', bubble))?.textContent || '';
        const em = Intl.Segmenter ? [...new Intl.Segmenter().segment(t.trim())][0]?.segment : Array.from(t.trim())[0];
        bubble.classList.remove('wiggle'); void bubble.offsetWidth; bubble.classList.add('wiggle');
        if (em) { burstAt(bubble, em, 10); play('reaction'); }
      };
    }
  });
  $$('[data-fx]', el).forEach((b) => b.onclick = (e) => { e.stopPropagation(); fx(b.dataset.fx); });
  $$('[data-poll]', el).forEach((pl) => $$('[data-opt]', pl).forEach((o) => o.onclick = (e) => { e.stopPropagation(); votePoll(pl.dataset.poll, Number(o.dataset.opt)); }));
  $$('[data-circle]', el).forEach(bindCircle);
  $$('[data-callback]', el).forEach((b) => b.onclick = () => startCall(S.current, b.dataset.callback === '1'));
  $$('[data-say]', el).forEach((b) => b.onclick = (e) => { e.stopPropagation(); const m = findMsg(b.dataset.say); if (m) speak(m.text, m.id); });
  $$('[data-view]', el).forEach((img) => img.onclick = () => openViewer(img.dataset.view));
  $$('[data-jump]', el).forEach((q) => q.onclick = () => jumpTo(Number(q.dataset.jump)));
  $$('[data-react]', el).forEach((b) => b.onclick = () => react(b.closest('.msg-row').dataset.id, b.dataset.react));
  $$('[data-voice]', el).forEach((v) => {
    const mid = Number(v.dataset.voice);
    $('.play', v).onclick = () => togglePlay(mid);
    $('.wave', v).onclick = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const k = (e.clientX - r.left) / r.width;
      if (player.id !== mid) togglePlay(mid, k); else if (player.audio.duration) player.audio.currentTime = k * player.audio.duration;
    };
  });
}

function findMsg(id) { return (S.msgs.get(S.current) || []).find((m) => String(m.id) === String(id)); }

async function jumpTo(id) {
  let row = $(`.msg-row[data-id="${id}"]`);
  // подгружаем историю, пока не найдём
  let guard = 0;
  while (!row && S.hasMore.get(S.current) && guard++ < 20) { await loadOlder(); row = $(`.msg-row[data-id="${id}"]`); }
  if (!row) return toast('Сообщение не найдено');
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.classList.remove('highlight'); void row.offsetWidth; row.classList.add('highlight');
}

let loadingOlder = false;
async function loadOlder() {
  const id = S.current; const list = S.msgs.get(id);
  if (loadingOlder || !list || !S.hasMore.get(id)) return;
  loadingOlder = true;
  try {
    const first = list.find((m) => typeof m.id === 'number');
    const older = await api(`/api/chats/${id}/messages?limit=50&before=${first ? first.id : ''}`);
    S.hasMore.set(id, older.length === 50);
    S.msgs.set(id, [...older, ...list]);
    if (S.current === id) renderMessages({ prepend: true });
  } catch { /* ignore */ }
  loadingOlder = false;
}

function onMessagesScroll() {
  const b = $('#messages');
  if (b.scrollTop < 300) loadOlder();
  updateScrollBtn();
  if (isAtBottom()) markRead();
}
function updateScrollBtn() {
  const btn = $('#scroll-down'); if (!btn) return;
  const c = S.chats.get(S.current);
  btn.classList.toggle('hide', isAtBottom());
  btn.innerHTML = ic('down') + (c?.unread ? `<span class="badge">${c.unread}</span>` : '');
}

function markRead() {
  const c = S.chats.get(S.current); const list = S.msgs.get(S.current);
  if (!c || !list || document.visibilityState !== 'visible') return;
  const last = [...list].reverse().find((m) => typeof m.id === 'number');
  if (!last || last.id <= c.lastReadId) return;
  if (!isAtBottom() && c.unread) return;
  c.lastReadId = last.id; c.unread = 0;
  S.socket?.emit('chat:read', { chatId: c.id, messageId: last.id });
  renderChatList(); renderFolders(); updateScrollBtn();
}

// ─────────── Контекстное меню сообщения ───────────
function messageMenu(id, x, y) {
  const m = findMsg(id); if (!m || m.pending || m.type === 'system') return;
  const c = S.chats.get(S.current);
  const mine = m.userId === S.me.id;
  const admin = c.role === 'owner' || c.role === 'admin';
  const canWrite = c.type !== 'channel' || admin;
  const items = [];
  if (!m.deleted) {
    if (canWrite) items.push(['Ответить', 'reply', () => setReply(m)]);
    if (m.text && m.type !== 'sticker') items.push(['Копировать', 'copy', () => { navigator.clipboard?.writeText(m.text).then(() => toast('Скопировано')); }]);
    if (m.text && m.type === 'text') items.push([S.translations.has(m.id) ? 'Скрыть перевод' : L('Перевести (Санёк)', 'Санёк, переведи'), 'translate', () => { if (S.translations.has(m.id)) { S.translations.delete(m.id); renderMessages(); } else translateMsg(m); }]);
    if (m.text && m.type === 'text') items.push(['Прочитать вслух', 'volume', () => speak(m.text, m.id)]);
    if (m.fileUrl) items.push(['Скачать', 'download', () => { const a = document.createElement('a'); a.href = src(m.fileUrl); a.download = m.fileName || ''; a.target = '_blank'; a.click(); }]);
    if (m.type !== 'call') items.push(['Переслать', 'forward', () => openForward(m)]);
    if (c.type === 'private' || c.type === 'saved' || admin) {
      const pinned = c.pinnedMessage?.id === m.id;
      items.push([pinned ? 'Открепить' : 'Закрепить', 'pin', () => S.socket.emit('message:pin', { id: m.id, pin: !pinned }, (r) => !r.ok && toast(r.error))]);
    }
    if (mine && (m.type === 'text' || (m.text && m.type !== 'poll'))) items.push(['Изменить', 'edit', () => setEdit(m)]);
  }
  if ((mine || admin) && !m.deleted) items.push(['Удалить', 'delete', async () => {
    if (await confirmBox('Удалить сообщение для всех?', 'Удалить')) S.socket.emit('message:delete', { id: m.id }, (r) => !r.ok && toast(r.error));
  }, true]);
  if (!items.length) return;
  let bar = null;
  if (!m.deleted) {
    bar = document.createElement('div'); bar.className = 'react-bar';
    bar.innerHTML = window.NMS_QUICK_REACTIONS.map((e) => `<button>${e}</button>`).join('');
    $$('button', bar).forEach((b) => b.onclick = () => { closeMenus(); react(m.id, b.textContent); });
  }
  const row = $(`.msg-row[data-id="${id}"]`); row?.classList.add('selected');
  showMenu(items, x, y, bar);
  const obs = new MutationObserver(() => { if (!$('.menu', layer)) { row?.classList.remove('selected'); obs.disconnect(); } });
  obs.observe(layer, { childList: true });
}

function react(id, emoji, noBurst) {
  vibrate(10); play('reaction');
  const m = findMsg(id);
  const mine = m?.reactions?.some((r) => r.user_id === S.me.id && r.emoji === emoji);
  if (!mine) {
    S.reactAnim = { id: Number(id), emoji };
    if (!noBurst) burstAt($(`.msg-row[data-id="${id}"] .bubble`), emoji, 9);
  }
  S.socket.emit('message:react', { id: Number(id), emoji }, (r) => !r.ok && toast(r.error));
}

function openForward(m) {
  const chats = [...S.chats.values()].filter((c) => c.type !== 'channel' || c.role !== 'member').sort(sortChats);
  const w = modal('Переслать', `<label class="search" style="margin-bottom:10px">${ic('search', 20)}<input id="fw-q" placeholder="Поиск чата"></label><div id="fw-list"></div>`);
  const draw = (q = '') => {
    $('#fw-list', w).innerHTML = chats.filter((c) => chatTitle(c).toLowerCase().includes(q.toLowerCase())).map((c, i) =>
      `<div class="user-pick" data-c="${c.id}" style="animation-delay:${i * 20}ms">${avatarHtml(chatAvatarObj(c), 'sm')}<div class="info"><div class="n">${esc(chatTitle(c))}</div></div></div>`).join('');
    $$('[data-c]', w).forEach((x) => x.onclick = () => {
      const cid = Number(x.dataset.c);
      S.socket.emit('message:forward', { messageId: m.id, chatId: cid }, (r) => {
        if (!r.ok) return toast(r.error);
        play('send'); toast('Сообщение переслано', { onClick: () => openChat(cid) });
      });
      w.close();
    });
  };
  draw();
  $('#fw-q', w).oninput = (e) => draw(e.target.value);
}

// ─────────── Поле ввода ───────────
function canWrite(c) {
  if (c.type === 'channel') return c.role !== 'member';
  if (c.type === 'private' && c.blocked) return false;
  return true;
}
function renderComposer() {
  const c = S.chats.get(S.current); const w = $('#composer-wrap'); if (!c || !w) return;
  if (!canWrite(c)) {
    w.innerHTML = c.type === 'channel'
      ? `<div class="composer-inner"><div class="readonly-bar act" style="flex:1" id="ch-mute">${c.muted ? 'Включить уведомления' : 'Выключить уведомления'}</div></div>`
      : `<div class="composer-inner"><div class="readonly-bar act" style="flex:1" id="unblock">Разблокировать</div></div>`;
    $('#ch-mute')?.addEventListener('click', () => patchChat(c.id, { muted: !c.muted }).then(renderComposer));
    $('#unblock')?.addEventListener('click', () => toggleBlock(c.peer.id, false));
    return;
  }
  w.innerHTML = `
    <div class="composer-inner">
      <div class="composer" id="composer">
        <div id="bar-slot"></div>
        <div class="row" id="comp-row">
          <button class="icon-btn" id="emoji-btn" title="Эмодзи и стикеры">${ic('smile')}</button>
          <textarea id="input" rows="1" placeholder="${L('Сообщение', 'Чё скажешь?')}" maxlength="4096"></textarea>
          <button class="icon-btn" id="attach-btn" title="Прикрепить">${ic('attach')}</button>
        </div>
      </div>
      <button class="send-btn" id="send-btn" title="Отправить (удерживайте — эффекты)">${ic('mic', 26, 'ic-mic')}${ic('send', 26, 'ic-send')}</button>
    </div>`;
  const input = $('#input');
  input.value = S.drafts[c.id] || '';
  autoGrow(); updateSendBtn();
  let lastTyping = 0;
  input.oninput = () => {
    autoGrow(); updateSendBtn();
    if (Date.now() - lastTyping > 2500 && input.value.trim()) { lastTyping = Date.now(); S.socket?.emit('typing', { chatId: c.id }); }
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && settings.enterSend && !('ontouchstart' in window && innerWidth < 820)) { e.preventDefault(); submitInput(); }
    if (e.key === 'Escape') { if (S.edit || S.reply) clearBar(); }
    if (e.key === 'ArrowUp' && !input.value) {
      const mine = [...(S.msgs.get(c.id) || [])].reverse().find((m) => m.userId === S.me.id && m.type === 'text' && !m.deleted && !m.pending);
      if (mine) { e.preventDefault(); setEdit(mine); }
    }
  };
  input.onpaste = (e) => {
    const f = [...(e.clipboardData?.files || [])][0];
    if (f) { e.preventDefault(); sendFile(f); }
  };
  const sb = $('#send-btn');
  sb.onclick = () => {
    if (sb.dataset.lp || S.dictating) return;
    if (recorder) return stopRecording(true);
    if (input.value.trim() || S.edit) return submitInput();
    if (isBotChat(c) && canDictate()) return startDictation();
    startRecording();
  };
  const fxMenu = (e) => { if (!input.value.trim() || S.edit || recorder) return; e.preventDefault?.(); openFxPicker(); };
  sb.oncontextmenu = fxMenu;
  let lpT;
  sb.addEventListener('touchstart', () => { lpT = setTimeout(() => { if (input.value.trim() && !S.edit && !recorder) { sb.dataset.lp = '1'; vibrate(25); openFxPicker(); setTimeout(() => delete sb.dataset.lp, 600); } }, 420); }, { passive: true });
  sb.addEventListener('touchend', () => clearTimeout(lpT));
  sb.addEventListener('touchmove', () => clearTimeout(lpT), { passive: true });
  $('#attach-btn').onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    showMenu([
      ['Фото или видео', 'image', async () => { const f = await pickFile('image/*,video/*'); if (f) sendFile(f); }],
      ['Файл', 'file', async () => { const f = await pickFile(); if (f) sendFile(f); }],
      [L('Видеокружок', 'Кружок'), 'circle', () => openCircleRecorder()],
      ...(c.type !== 'saved' ? [['Опрос', 'poll', () => openPollCreator()]] : []),
      ...(isBotChat(c) ? [[L('Голосовой ввод', 'Сказать голосом'), 'mic', () => startDictation()]] : []),
    ], r.left - 170, r.top - 230);
  };
  $('#emoji-btn').onclick = toggleEmoji;
  // drag & drop файлов
  const area = $('#chat-area');
  area.ondragover = (e) => e.preventDefault();
  area.ondrop = (e) => { e.preventDefault(); [...e.dataTransfer.files].slice(0, 10).forEach(sendFile); };
  if (!('ontouchstart' in window)) setTimeout(() => input.focus(), 50);
  drawBar();
}
function autoGrow() { const i = $('#input'); if (!i) return; i.style.height = 'auto'; i.style.height = Math.min(i.scrollHeight, 180) + 'px'; }
function updateSendBtn() { const i = $('#input'); $('#send-btn')?.classList.toggle('can-send', !!(i && (i.value.trim() || S.edit))); }
function saveDraft() { const i = $('#input'); if (i && S.current) S.drafts[S.current] = S.edit ? '' : i.value; }

function setReply(m) { S.edit = null; S.reply = m; drawBar(); $('#input')?.focus(); }
function setEdit(m) { S.reply = null; S.edit = m; const i = $('#input'); i.value = m.text; autoGrow(); updateSendBtn(); drawBar(); i.focus(); }
function clearBar() { if (S.edit) { $('#input').value = ''; autoGrow(); } S.reply = null; S.edit = null; drawBar(); updateSendBtn(); }
function drawBar() {
  const slot = $('#bar-slot'); if (!slot) return;
  const m = S.reply || S.edit;
  if (!m) { slot.innerHTML = ''; return; }
  slot.innerHTML = `<div class="bar">${ic(S.edit ? 'edit' : 'reply', 22)}<div class="line"></div><div class="b-body">
    <div class="b-t">${S.edit ? 'Редактирование' : 'Ответ ' + esc(authorOf(m).name)}</div><div class="b-p">${esc(previewText(m))}</div></div>
    <button class="icon-btn" id="bar-close" style="width:36px;height:36px">${ic('close', 20)}</button></div>`;
  $('#bar-close').onclick = clearBar;
  $('svg', slot).style.color = 'var(--accent)';
}

function submitInput() {
  const input = $('#input'); const text = input.value.trim();
  if (S.edit) {
    const m = S.edit;
    if (text && text !== m.text) S.socket.emit('message:edit', { id: m.id, text }, (r) => !r.ok && toast(r.error));
    input.value = ''; clearBar(); autoGrow(); updateSendBtn(); return;
  }
  if (!text) return;
  S.voiceMode = false;
  // длинный текст режем на части
  const parts = text.match(/[\s\S]{1,4096}/g);
  const effect = S.nextEffect || (settings.effects && window.NMSFx ? NMSFx.detect(text) : null);
  S.nextEffect = null;
  parts.forEach((p, i) => sendMessage({ type: 'text', text: p, replyTo: i === 0 ? S.reply?.id : undefined, effect: i === 0 && effect ? effect : undefined }));
  input.value = ''; S.drafts[S.current] = ''; S.reply = null; drawBar(); autoGrow(); updateSendBtn();
  closeEmoji();
}

let tmpSeq = 0;
function addPending(chatId, data) {
  const m = {
    id: `tmp${++tmpSeq}`, chatId, userId: S.me.id, type: data.type, text: data.text || '', fileUrl: data.fileUrl, fileName: data.fileName,
    fileSize: data.fileSize, duration: data.duration, replyTo: data.replyTo ? (() => { const r = findMsg(data.replyTo); return r ? { id: r.id, author: authorOf(r).name, type: r.type, text: r.text } : null; })() : null,
    createdAt: Date.now(), pending: true, reactions: [], progress: data.progress, effect: data.effect, poll: data.poll,
  };
  if (!S.msgs.has(chatId)) S.msgs.set(chatId, []);
  S.msgs.get(chatId).push(m);
  if (S.current === chatId) renderMessages({ animateId: m.id, forceBottom: true, smooth: true });
  return m;
}
function sendMessage(data, existing) {
  const chatId = S.current; if (!chatId) return;
  const pm = existing || addPending(chatId, data);
  play('send'); vibrate(8);
  const sb = $('#send-btn');
  if (sb) { sb.classList.remove('fly'); void sb.offsetWidth; sb.classList.add('fly'); setTimeout(() => sb.classList.remove('fly'), 600); }
  if (data.effect) setTimeout(() => fx(data.effect), 120);
  emitSend({ ...data, chatId }, pm);
}
function emitSend(payload, pm) {
  S.socket.emit('message:send', payload, (r) => {
    const list = S.msgs.get(payload.chatId) || [];
    const i = list.indexOf(pm);
    if (!r.ok) {
      if (i >= 0) list.splice(i, 1);
      play('error'); vibrate([30, 40, 30]);
      toast(r.error || 'Не удалось отправить');
    } else if (i >= 0) {
      if (list.some((m) => m.id === r.message.id)) list.splice(i, 1); else list[i] = r.message;
    }
    if (S.current === payload.chatId) renderMessages();
  });
}

async function sendFile(file) {
  const chatId = S.current; if (!chatId) return;
  if (file.size > 25 * 1024 * 1024) return toast('Файл больше 25 МБ');
  const isImg = /^image\/(jpeg|png|gif|webp)/.test(file.type);
  const isVid = /^video\//.test(file.type);
  const type = isImg ? 'image' : isVid ? 'video' : 'file';
  const blob = isImg && file.type !== 'image/gif' ? await resizeImage(file) : file;
  const localUrl = URL.createObjectURL(blob);
  const replyTo = S.reply?.id; S.reply = null; drawBar();
  const pm = addPending(chatId, { type, fileUrl: localUrl, fileName: file.name, fileSize: blob.size, progress: 0, replyTo });
  try {
    let lastDraw = 0;
    const r = await upload(blob, (p) => {
      pm.progress = p;
      if (Date.now() - lastDraw > 120 && S.current === chatId) { lastDraw = Date.now(); renderMessages(); }
    }, isImg && blob !== file ? file.name.replace(/\.\w+$/, '') + '.jpg' : file.name);
    delete pm.progress;
    sendMessage({ type, fileUrl: r.url, fileName: r.name, fileSize: r.size, replyTo }, pm);
    pm.fileUrl = r.url;
  } catch (e) {
    const list = S.msgs.get(chatId); list.splice(list.indexOf(pm), 1);
    if (S.current === chatId) renderMessages();
    toast(e.message);
  }
}

// ─────────── Эмодзи и стикеры ───────────
function toggleEmoji() { $('.emoji-panel') ? closeEmoji() : openEmoji(); }
function closeEmoji() { $('.emoji-panel')?.remove(); }
function openEmoji() {
  const p = document.createElement('div'); p.className = 'emoji-panel';
  const cats = window.NMS_EMOJI;
  p.innerHTML = `<div class="emoji-tabs">${cats.map((c, i) => `<button data-i="${i}" title="${c.name}">${c.icon}</button>`).join('')}<button data-i="st" title="Стикеры">🎨</button></div><div class="emoji-grid" id="eg"></div>`;
  $('#composer-wrap').append(p);
  const grid = $('#eg', p);
  const show = (i) => {
    $$('.emoji-tabs button', p).forEach((b) => b.classList.toggle('on', b.dataset.i === String(i)));
    if (i === 'st') {
      grid.className = 'emoji-grid stickers';
      grid.innerHTML = '<div class="cat">Стикеры — отправляются большими</div>' + window.NMS_STICKERS.map((e) => `<button data-st="${e}">${e}</button>`).join('');
    } else {
      grid.className = 'emoji-grid';
      grid.innerHTML = `<div class="cat">${cats[i].name}</div>` + cats[i].list.map((e) => `<button>${e}</button>`).join('');
    }
    grid.scrollTop = 0;
  };
  show(0);
  $$('.emoji-tabs button', p).forEach((b) => b.onclick = () => show(b.dataset.i === 'st' ? 'st' : Number(b.dataset.i)));
  grid.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.st) { sendMessage({ type: 'sticker', text: b.dataset.st }); closeEmoji(); return; }
    const i = $('#input'); const s = i.selectionStart ?? i.value.length;
    i.value = i.value.slice(0, s) + b.textContent + i.value.slice(i.selectionEnd ?? s);
    i.selectionStart = i.selectionEnd = s + b.textContent.length;
    autoGrow(); updateSendBtn();
  };
  setTimeout(() => document.addEventListener('pointerdown', function h(e) {
    if (!e.target.closest('.emoji-panel, #emoji-btn')) { closeEmoji(); document.removeEventListener('pointerdown', h); }
  }), 0);
}

// ─────────── Голосовые сообщения ───────────
let recorder = null;
async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Запись звука не поддерживается');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { return toast('Нет доступа к микрофону'); }
  const mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = []; const started = Date.now(); const chatId = S.current;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const an = ctx.createAnalyser(); an.fftSize = 256; ctx.createMediaStreamSource(stream).connect(an);
  const data = new Uint8Array(an.frequencyBinCount);
  recorder = { rec, stream, ctx, started, chunks, chatId, mime: rec.mimeType || mime };
  rec.start(250);
  vibrate(30); play('record');
  const row = $('#comp-row');
  row.dataset.html = row.innerHTML;
  row.innerHTML = `<div class="rec-bar"><span class="rec-dot"></span><span class="t" id="rec-t">0:00</span><div class="lvl" id="lvl"></div><button class="cancel" id="rec-cancel">Отмена</button></div>`;
  $('#send-btn').classList.add('recording', 'can-send');
  $('#rec-cancel').onclick = () => stopRecording(false);
  let typingTick = 0;
  recorder.timer = setInterval(() => {
    const sec = (Date.now() - started) / 1000;
    $('#rec-t') && ($('#rec-t').textContent = fmtDur(sec));
    an.getByteTimeDomainData(data);
    let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
    const lvl = $('#lvl');
    if (lvl) { const i = document.createElement('i'); i.style.height = Math.max(3, Math.min(28, peak / 2.5)) + 'px'; lvl.append(i); if (lvl.children.length > 80) lvl.firstChild.remove(); }
    if (Date.now() - typingTick > 2500) { typingTick = Date.now(); S.socket?.emit('typing', { chatId, kind: 'recording' }); }
    if (sec > 300) stopRecording(true);
  }, 100);
}
function stopRecording(send) {
  const r = recorder; if (!r) return; recorder = null;
  clearInterval(r.timer);
  const duration = (Date.now() - r.started) / 1000;
  r.rec.onstop = async () => {
    r.stream.getTracks().forEach((t) => t.stop()); r.ctx.close?.();
    if (!send || duration < 0.7) { if (send) toast('Слишком короткое сообщение'); return; }
    const blob = new Blob(r.chunks, { type: r.mime || 'audio/webm' });
    const ext = /mp4/.test(r.mime) ? 'm4a' : /ogg/.test(r.mime) ? 'ogg' : 'webm';
    const pm = addPending(r.chatId, { type: 'voice', fileUrl: URL.createObjectURL(blob), duration });
    try {
      const up = await upload(blob, null, `voice.${ext}`);
      sendMessage({ type: 'voice', fileUrl: up.url, fileSize: up.size, duration }, pm);
    } catch (e) { const l = S.msgs.get(r.chatId); l.splice(l.indexOf(pm), 1); renderMessages(); toast(e.message); }
  };
  r.rec.stop();
  const row = $('#comp-row');
  if (row) renderComposer();
}

// Плеер голосовых
const player = { audio: new Audio(), id: null };
player.audio.ontimeupdate = () => syncPlayer();
player.audio.onended = () => {
  const finished = player.id; player.id = null; syncPlayer(finished);
  // автоматически играть следующее голосовое
  const list = S.msgs.get(S.current) || []; const i = list.findIndex((m) => m.id === finished);
  const next = list.slice(i + 1).find((m) => m.type === 'voice' && !m.deleted);
  if (next && i >= 0) togglePlay(next.id);
};
function togglePlay(id, at) {
  const m = findMsg(id); if (!m) return;
  if (player.id === id) { player.audio.paused ? player.audio.play() : player.audio.pause(); return syncPlayer(); }
  const prev = player.id;
  player.id = id; player.audio.src = src(m.fileUrl);
  player.audio.onloadedmetadata = () => { if (at && isFinite(player.audio.duration)) player.audio.currentTime = at * player.audio.duration; };
  player.audio.play().catch(() => toast('Не удалось воспроизвести'));
  syncPlayer(prev);
}
function syncPlayer(prevId) {
  for (const id of [player.id, prevId]) {
    if (id === null || id === undefined) continue;
    const v = $(`[data-voice="${id}"]`); if (!v) continue;
    const m = findMsg(id);
    const active = player.id === id;
    $('.play', v).innerHTML = ic(active && !player.audio.paused ? 'pause' : 'play', 24);
    const d = player.audio.duration;
    const pr = active && d && isFinite(d) ? player.audio.currentTime / d : 0;
    const bars = $$('.wave i', v); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length < pr));
    $('.dur', v).textContent = fmtDur(active ? player.audio.currentTime : m?.duration);
  }
}

// ─────────── Просмотр медиа ───────────
function openViewer(url) {
  const v = document.createElement('div'); v.className = 'viewer';
  v.innerHTML = `<img src="${esc(src(url))}" alt=""><div class="v-top"><a class="icon-btn" href="${esc(src(url))}" download target="_blank">${ic('download')}</a><button class="icon-btn">${ic('close')}</button></div>`;
  layer.append(v);
  let closed = false;
  pushBack(() => { closed = true; v.style.transition = 'opacity .2s'; v.style.opacity = '0'; setTimeout(() => v.remove(), 200); });
  v.onclick = (e) => { if (!e.target.closest('a') && !closed) popBack(); };
}

// ─────────── Информация о чате ───────────
async function openChatInfo(id) {
  const c = S.chats.get(id); if (!c) return;
  const isGroup = c.type === 'group' || c.type === 'channel';
  const admin = c.role === 'owner' || c.role === 'admin';
  const w = modal(c.type === 'private' ? 'Информация' : c.type === 'saved' ? 'Избранное' : c.type === 'channel' ? 'Канал' : 'Группа', '<div style="padding:30px;display:grid;place-items:center"><div class="spinner" style="border-color:var(--hover);border-top-color:var(--accent)"></div></div>');
  const body = $('.modal-body', w);
  let user = null, members = [], media = [];
  try {
    [user, members, media] = await Promise.all([
      c.type === 'private' && c.peer ? api(`/api/users/${c.peer.id}`) : null,
      isGroup ? api(`/api/chats/${id}/members`) : [],
      api(`/api/chats/${id}/media`),
    ]);
  } catch (e) { toast(e.message); }
  const draw = () => {
    const cc = S.chats.get(id) || c;
    const st = chatStatus(cc);
    let html = `<div class="profile-top"><div id="ci-av" style="display:inline-block">${avatarHtml(chatAvatarObj(cc), 'lg').replace('class="avatar', `class="avatar ${isGroup && admin ? 'editable' : ''}`)}</div>
      <div class="pn">${esc(chatTitle(cc))}</div><div class="ps ${st.cls}">${esc(st.text)}</div></div>`;
    if (c.type === 'private' && user && user.bot) {
      html += `<div class="info-list"><button class="action-row" id="ci-mem">🧠<span class="grow">Что Санёк помнит обо мне</span></button>
        <div class="info-row">${ic('info')}<div><div class="v">${esc(user.bio || '')}</div><div class="k">Переписка удаляется через сутки · ID ${esc(user.publicId || '')}</div></div></div></div>`;
    } else if (c.type === 'private' && user) {
      const relTxt = { friend: L('В друзьях', 'Свой ✓'), outgoing: 'Заявка ушла', incoming: 'Принять заявку', none: L('В друзья', 'В пацаны') }[user.relation] || 'В друзья';
      html += `<div class="quick-actions"><button id="qa-msg">${ic('chat')}Сообщение</button><button id="qa-call">${ic('phone')}Звонок</button><button id="qa-video">${ic('videocam')}Видео</button><button id="qa-mute">${ic(cc.muted ? 'bell' : 'bellOff')}${cc.muted ? 'Включить' : 'Без звука'}</button>
        <button id="qa-contact">${ic('personAdd')}${relTxt}</button></div>
        <div class="info-list">
        <button class="action-row" id="qa-id">${ic('info')}<div class="grow"><div class="v" style="letter-spacing:2px">${esc(user.publicId || '')}</div><div class="k" style="color:var(--text-2);font-size:13px">ID</div></div></button>
        ${user.username ? `<div class="info-row">${ic('at')}<div><div class="v">@${esc(user.username)}</div><div class="k">Имя пользователя</div></div></div>` : ''}
        ${user.bio ? `<div class="info-row">${ic('info')}<div><div class="v">${esc(user.bio)}</div><div class="k">О себе</div></div></div>` : ''}
        ${user.statusText || user.statusEmoji ? `<div class="info-row"><span style="font-size:22px;width:24px;text-align:center">${esc(user.statusEmoji || '💬')}</span><div><div class="v">${esc(user.statusText || '')}</div><div class="k">Статус</div></div></div>` : ''}
        <div class="info-row">${ic('trophy')}<div><div class="v">${lvl(user.level)[0]} ${esc(lvl(user.level)[1])}</div><div class="k">Уровень ${user.level || 1} · ${user.xp || 0} XP</div></div></div>
        </div>`;
    }
    if (isGroup) {
      if (cc.description) html += `<div class="info-list"><div class="info-row">${ic('info')}<div><div class="v">${esc(cc.description)}</div><div class="k">Описание</div></div></div></div>`;
      html += `<div class="info-list">
        <button class="action-row" id="ci-mute">${ic('bell')}<span class="grow">Уведомления</span><span class="switch ${cc.muted ? '' : 'on'}"></span></button>
        ${admin ? `<button class="action-row" id="ci-rename">${ic('edit')}<span class="grow">Изменить название</span></button>
        <button class="action-row" id="ci-desc">${ic('info')}<span class="grow">Изменить описание</span></button>` : ''}
      </div>`;
      html += `<div class="section-title">${members.length} ${c.type === 'channel' ? plural(members.length, 'подписчик', 'подписчика', 'подписчиков') : plural(members.length, 'участник', 'участника', 'участников')}</div>
        <div class="info-list" style="padding:4px">${admin ? `<button class="action-row" id="ci-add" style="color:var(--accent)">${ic('personAdd')}<span class="grow">Добавить ${c.type === 'channel' ? 'подписчиков' : 'участников'}</span></button>` : ''}
        ${members.map((u) => userRow(u)).join('')}</div>`;
    }
    if (media.length) html += `<div class="section-title">Медиа</div><div class="media-grid">${media.map((m) => m.type === 'image'
      ? `<img src="${esc(src(m.fileUrl))}" data-view="${esc(m.fileUrl)}" loading="lazy">` : `<video src="${esc(src(m.fileUrl))}" preload="metadata"></video>`).join('')}</div>`;
    if (c.type === 'private' && user && !user.bot) {
      html += `<div class="info-list"><button class="action-row danger" id="ci-block">${ic('block')}<span class="grow">${user.blocked ? 'Разблокировать' : 'Заблокировать'}</span></button>
        <button class="action-row danger" id="ci-leave">${ic('delete')}<span class="grow">Удалить чат</span></button></div>`;
    } else if (isGroup) html += `<div class="info-list"><button class="action-row danger" id="ci-leave">${ic('logout')}<span class="grow">Покинуть ${c.type === 'channel' ? 'канал' : 'группу'}</span></button></div>`;
    body.innerHTML = html;
    $$('[data-view]', body).forEach((i) => i.onclick = () => openViewer(i.dataset.view));
    $$('[data-u]', body).forEach((x) => {
      const uid = Number(x.dataset.u);
      x.onclick = (e) => {
        if (uid === S.me.id) return;
        const u = members.find((m) => m.id === uid);
        const items = [['Написать', 'chat', () => { w.close(); setTimeout(() => openPrivate(uid), 250); }]];
        if (c.role === 'owner' && u.role !== 'owner') items.push([u.role === 'admin' ? 'Снять админа' : 'Сделать админом', 'star', async () => {
          try { await api(`/api/chats/${id}/admins/${uid}`, { body: { admin: u.role !== 'admin' } }); u.role = u.role === 'admin' ? 'member' : 'admin'; draw(); } catch (er) { toast(er.message); }
        }]);
        if (admin && u.role !== 'owner') items.push(['Удалить из чата', 'delete', async () => {
          try { await api(`/api/chats/${id}/members/${uid}`, { method: 'DELETE' }); members = members.filter((m) => m.id !== uid); draw(); } catch (er) { toast(er.message); }
        }, true]);
        showMenu(items, e.clientX, e.clientY);
      };
    });
    $('#qa-msg')?.addEventListener('click', () => w.close());
    $('#qa-call')?.addEventListener('click', () => { w.close(); setTimeout(() => startCall(id, false), 250); });
    $('#qa-video')?.addEventListener('click', () => { w.close(); setTimeout(() => startCall(id, true), 250); });
    $('#ci-mem')?.addEventListener('click', () => { w.close(); setTimeout(openBotMemory, 250); });
    $('#qa-mute')?.addEventListener('click', async () => { await patchChat(id, { muted: !cc.muted }); draw(); });
    $('#qa-id')?.addEventListener('click', () => { navigator.clipboard?.writeText(user.publicId); toast('ID скопирован'); });
    $('#qa-contact')?.addEventListener('click', async () => {
      try {
        if (user.relation === 'friend') {
          if (!await confirmBox(`Убрать ${user.name} из друзей?`, 'Убрать')) return;
          await api(`/api/friends/${user.id}`, { method: 'DELETE' }); user.relation = 'none';
        } else if (user.relation === 'incoming') { await api(`/api/friends/${user.id}/accept`, { method: 'POST' }); user.relation = 'friend'; toast(L('Теперь вы друзья 🤝', 'Теперь вы свои 🤝')); }
        else if (user.relation === 'none') { const r = await api('/api/friends/request', { body: { userId: user.id } }); user.relation = r.status; toast(r.status === 'friend' ? L('Теперь вы друзья 🤝', 'Теперь вы свои 🤝') : 'Заявка отправлена'); }
        draw();
      } catch (e) { toast(e.message); }
    });
    $('#ci-mute')?.addEventListener('click', async () => { await patchChat(id, { muted: !cc.muted }); draw(); });
    $('#ci-rename')?.addEventListener('click', async () => {
      const t = await promptBox('Название', 'Новое название', cc.title); if (!t) return;
      try { S.chats.set(id, await api(`/api/chats/${id}`, { method: 'PATCH', body: { title: t } })); draw(); } catch (e) { toast(e.message); }
    });
    $('#ci-desc')?.addEventListener('click', async () => {
      const t = await promptBox('Описание', 'Описание', cc.description || ''); if (t === null) return;
      try { S.chats.set(id, await api(`/api/chats/${id}`, { method: 'PATCH', body: { description: t } })); draw(); } catch (e) { toast(e.message); }
    });
    $('#ci-av')?.addEventListener('click', async () => {
      if (!isGroup || !admin) return;
      try { const url = await pickAvatar(); if (!url) return; S.chats.set(id, await api(`/api/chats/${id}`, { method: 'PATCH', body: { avatar: url } })); draw(); } catch (e) { toast(e.message); }
    });
    $('#ci-add')?.addEventListener('click', () => addMembers(id, (list) => { members = list; draw(); }));
    $('#ci-block')?.addEventListener('click', async () => { await toggleBlock(user.id, !user.blocked); user.blocked = !user.blocked; draw(); });
    $('#ci-leave')?.addEventListener('click', () => { w.close(); setTimeout(() => leaveChat(id), 250); });
  };
  draw();
}

function addMembers(chatId, done) {
  const sel = new Set();
  const w = modal('Добавить участников', `<label class="search" style="margin-bottom:8px">${ic('search', 20)}<input id="am-q" placeholder="Поиск людей"></label><div id="am-list"></div>`,
    { foot: '<button class="btn" id="am-ok">Добавить</button>' });
  const have = new Set((S.members.get(chatId) || []).map((u) => u.id));
  let shown = [...knownUsers().values()].filter((u) => !have.has(u.id));
  const draw = () => {
    $('#am-list', w).innerHTML = shown.map((u) => userRow(u, `<span class="check ${sel.has(u.id) ? 'on' : ''}">${ic('check', 16)}</span>`)).join('') || '<div class="empty" style="padding:20px">Найдите людей через поиск</div>';
    $$('[data-u]', w).forEach((x) => x.onclick = () => { const id = Number(x.dataset.u); sel.has(id) ? sel.delete(id) : sel.add(id); draw(); });
  };
  draw();
  let t;
  $('#am-q', w).oninput = (e) => {
    clearTimeout(t); const q = e.target.value.trim();
    t = setTimeout(async () => { shown = q.length < 2 ? [...knownUsers().values()] : await api(`/api/users/search?q=${encodeURIComponent(q)}`).catch(() => []); shown = shown.filter((u) => !have.has(u.id)); draw(); }, 250);
  };
  $('#am-ok', w).onclick = async () => {
    try {
      await api(`/api/chats/${chatId}/members`, { body: { userIds: [...sel] } });
      const list = await api(`/api/chats/${chatId}/members`); S.members.set(chatId, list);
      w.close(); done(list);
    } catch (e) { toast(e.message); }
  };
}

function openChatSearch(id) {
  const w = modal('Поиск по чату', `<label class="search" style="margin-bottom:10px">${ic('search', 20)}<input id="cs-q" placeholder="Текст сообщения"></label><div id="cs-list"></div>`);
  let t;
  $('#cs-q', w).oninput = (e) => {
    clearTimeout(t); const q = e.target.value.trim();
    t = setTimeout(async () => {
      if (!q) { $('#cs-list', w).innerHTML = ''; return; }
      const res = await api(`/api/chats/${id}/search?q=${encodeURIComponent(q)}`).catch(() => []);
      $('#cs-list', w).innerHTML = res.length ? res.map((m) => {
        const a = authorOf(m);
        return `<div class="user-pick" data-m="${m.id}">${avatarHtml(a, 'sm')}<div class="info"><div class="n">${esc(a.name)} <span style="font-weight:400;color:var(--text-3);font-size:12px">${listTime(m.createdAt)}</span></div><div class="s">${esc(m.text)}</div></div></div>`;
      }).join('') : '<div class="empty">Ничего не найдено</div>';
      $$('[data-m]', w).forEach((x) => x.onclick = () => { w.close(); setTimeout(() => jumpTo(Number(x.dataset.m)), 250); });
    }, 300);
  };
  setTimeout(() => $('#cs-q', w)?.focus(), 150);
}

// ═══════════════════════ РЕАЛЬНОЕ ВРЕМЯ ═══════════════════════
function connectSocket() {
  const s = io(SERVER || undefined, { auth: { token: S.token }, transports: ['websocket', 'polling'] });
  S.socket = s;
  s.on('connect_error', (e) => { if (e.message === 'unauthorized') logout(true); });
  bindExtraSocket(s);
  s.on('connect', async () => {
    if (S.connected) {
      // переподключение — обновим данные
      try {
        const chats = await api('/api/chats'); S.chats = new Map(chats.map((c) => [c.id, c]));
        if (S.current) { const list = await api(`/api/chats/${S.current}/messages?limit=50`); S.msgs.set(S.current, list); S.hasMore.set(S.current, list.length === 50); renderMessages(); renderChatHead(); }
        for (const k of [...S.msgs.keys()]) if (k !== S.current) S.msgs.delete(k);
        renderChatList(); renderFolders();
      } catch { /* ignore */ }
    }
    S.connected = true;
  });

  s.on('message:new', (m) => {
    const list = S.msgs.get(m.chatId);
    if (list && !list.some((x) => x.id === m.id)) {
      if (m.userId === S.me.id) {
        // наше сообщение (возможно, с другого устройства) — заменим «ожидающее», если есть
        const i = list.findIndex((x) => x.pending && x.type === m.type && x.text === m.text && x.progress === undefined && !String(x.fileUrl || '').startsWith('blob:'));
        if (i >= 0) list[i] = m; else list.push(m);
      } else list.push(m);
      if (S.current === m.chatId) {
        const bottom = isAtBottom();
        S.typing.get(m.chatId)?.delete(m.userId); renderTyping();
        renderMessages({ animateId: m.id, smooth: true });
        if (bottom) markRead();
        else { const sd = $('#scroll-down'); sd?.classList.remove('bump'); void sd?.offsetWidth; sd?.classList.add('bump'); }
        if (m.effect && m.userId !== S.me.id && document.visibilityState === 'visible') setTimeout(() => fx(m.effect), 200);
        if (S.voiceMode && m.type === 'text' && authorOf(m).bot && document.visibilityState === 'visible') speak(m.text, m.id);
      }
    }
    // очистить индикатор печати автора
    S.typing.get(m.chatId)?.delete(m.userId);
    if (m.userId !== S.me.id && m.type !== 'system') notifyMessage(m);
  });

  s.on('message:update', (m) => {
    const list = S.msgs.get(m.chatId); if (!list) return;
    const i = list.findIndex((x) => x.id === m.id); if (i < 0) return;
    const old = list[i];
    list[i] = m;
    if (S.current !== m.chatId) return;
    // новая реакция — подпрыгивает
    const added = (m.reactions || []).find((r) => !(old.reactions || []).some((o) => o.user_id === r.user_id && o.emoji === r.emoji));
    if (added) { S.reactAnim = { id: m.id, emoji: added.emoji }; if (added.user_id !== S.me.id) { play('reaction'); burstAt($(`.msg-row[data-id="${m.id}"] .bubble`), added.emoji, 7); } }
    // удаление — «пуф»
    const row = $(`.msg-row[data-id="${m.id}"]`);
    if (m.deleted && !old.deleted && row && settings.effects) { row.classList.add('poof'); setTimeout(() => renderMessages(), 420); }
    else renderMessages();
  });

  s.on('chat:update', (c) => {
    if (!c) return;
    const isNew = !S.chats.has(c.id);
    if (S.current === c.id && document.visibilityState === 'visible' && isAtBottom()) { c.unread = 0; }
    S.chats.set(c.id, c);
    renderChatList(isNew); renderFolders();
    if (S.current === c.id) { renderChatHead(); updateTicks(); if (isNew) renderComposer(); }
    if (S.current === c.id && c.unread) updateScrollBtn();
  });

  s.on('chat:removed', ({ chatId }) => {
    const c = S.chats.get(chatId);
    S.chats.delete(chatId); S.msgs.delete(chatId);
    if (S.current === chatId) { closeChat(); toast(`Вы больше не участник «${chatTitle(c)}»`); }
    renderChatList(); renderFolders();
  });

  s.on('chat:read', ({ chatId, userId, messageId }) => {
    const c = S.chats.get(chatId); if (!c) return;
    if (userId !== S.me.id) { c.othersReadId = Math.max(c.othersReadId || 0, messageId); renderChatList(); if (S.current === chatId) updateTicks(); }
  });

  s.on('user:update', (u) => {
    S.users.set(u.id, { ...(S.users.get(u.id) || {}), ...u });
    for (const c of S.chats.values()) if (c.peer?.id === u.id) c.peer = { ...c.peer, ...u };
    for (const list of S.members.values()) { const x = list.find((y) => y.id === u.id); if (x) Object.assign(x, u); }
    if (u.id === S.me.id) Object.assign(S.me, u);
    renderChatList();
    const c = S.chats.get(S.current);
    if (c && (c.peer?.id === u.id || c.type === 'group')) renderChatHead();
  });

  s.on('bot:status', ({ chatId, status }) => {
    if (status === 'think' && !S.botStatus.has(chatId) && S.current === chatId && document.visibilityState === 'visible') play('botthink');
    if (status === 'done') S.botStatus.delete(chatId); else S.botStatus.set(chatId, status);
    const here = S.current === chatId && document.visibilityState === 'visible';
    if (here) {
      if (status === 'search' || status === 'fetch') play('botsearch');
      else if (status === 'remember') { play('botremember'); burstAt($('#chat-head .avatar'), '✍️', 6); }
    }
    if (S.current === chatId) { renderChatHead(); renderTyping(); }
    renderChatList();
  });
  s.on('chat:pruned', ({ chatId, before }) => {
    const list = S.msgs.get(chatId); if (!list) return;
    S.msgs.set(chatId, list.filter((m) => m.pending || m.createdAt >= before));
    if (S.current === chatId) renderMessages();
  });
  s.on('friends:update', (d) => { S.friends = d; updateFriendBadge(); window.__friendsRedraw?.(); });
  s.on('friends:request', (u) => {
    play('friend'); vibrate([20, 60, 20]);
    toast('', { html: `${avatarHtml(u, 'sm')}<div class="tb"><div class="tn">${esc(u.name)}</div><div class="tt">${L('хочет добавить вас в друзья', 'хочет в твои пацаны')} · ID ${esc(u.publicId)}</div></div>`, onClick: openFriends, time: 6000 });
  });
  s.on('friends:accepted', (u) => {
    play('welcome');
    toast('', { html: `${avatarHtml(u, 'sm')}<div class="tb"><div class="tn">${esc(u.name)}</div><div class="tt">${L('принял(а) вашу заявку 🤝', 'теперь свой 🤝')}</div></div>`, onClick: () => openPrivate(u.id), time: 5000 });
  });

  s.on('typing', ({ chatId, userId, name, kind }) => {
    if (userId === S.me.id) return;
    if (!S.typing.has(chatId)) S.typing.set(chatId, new Map());
    const t = S.typing.get(chatId);
    clearTimeout(t.get(userId)?.timer);
    t.set(userId, { name, kind, timer: setTimeout(() => { t.delete(userId); refreshTyping(chatId); }, 4000) });
    refreshTyping(chatId);
  });
}
function refreshTyping(chatId) {
  renderChatList();
  if (S.current === chatId) { renderChatHead(); renderTyping(); }
}
// «печатает…» — пузырёк с точками прямо в переписке
function renderTyping() {
  const el = $('#typing-row'); if (!el) return;
  const t = S.typing.get(S.current);
  const who = t ? [...t.values()] : [];
  const c = S.chats.get(S.current);
  if (!who.length) {
    const b = $('.typing-msg', el);
    if (b && !b.classList.contains('out')) { b.classList.add('out'); setTimeout(() => { if (b.classList.contains('out')) b.remove(); }, 260); }
    return;
  }
  const rec = who.some((w) => w.kind === 'recording');
  const bs = S.botStatus.get(S.current);
  const label = bs && bs !== 'think' ? `<div class="author">Санёк ${esc(BOT_STATUS[bs])}</div>` : c?.type === 'group' ? `<div class="author">${esc(who.map((w) => w.name).join(', '))}</div>` : '';
  const html = `${label}<span class="tdots ${rec ? 'rec' : ''} ${bs ? 'bot ' + bs : ''}">${rec ? '🎤 ' : ''}${bs === 'search' ? '<b class="radar"></b>' : ''}<i></i><i></i><i></i></span>`;
  let b = $('.typing-msg', el);
  const bottom = isAtBottom();
  if (!b || b.classList.contains('out')) { el.innerHTML = '<div class="msg-row in first last typing-msg"><div class="bubble"></div></div>'; b = $('.typing-msg', el); }
  $('.bubble', b).innerHTML = html;
  if (bottom) scrollBottom(true);
}
function updateTicks() {
  const c = S.chats.get(S.current); if (!c) return;
  $$('.msg-row.out').forEach((row) => {
    const id = Number(row.dataset.id); if (!id) return;
    const meta = $('.meta', row); if (!meta) return;
    const svg = meta.querySelector('svg:last-child'); if (!svg || svg.classList.contains('clock')) return;
    const read = c.othersReadId >= id || c.type === 'saved';
    const html = ic(read ? 'checks' : 'check', 16, read ? 'read' : '');
    if (svg.outerHTML !== html) svg.outerHTML = html;
  });
}

// ─────────── Ассистент Санёк ───────────
const BOT_STATUS = { draw: 'рисует 🎨', think: 'думает', search: 'пробивает в интернете 🔎', fetch: 'читает страницу 📄', remember: 'записывает ✍️' };
function isBotChat(c) { return !!c?.peer?.bot; }
async function openBotMemory() {
  const w = modal('Что Санёк помнит', '<div style="padding:30px;display:grid;place-items:center"><div class="spinner"></div></div>', { width: 440 });
  const body = $('.modal-body', w);
  const draw = async () => {
    let d; try { d = await api('/api/assistant/memory'); } catch (e) { body.innerHTML = esc(e.message); return; }
    body.innerHTML = `<div class="bot-mem-head"><div class="avatar lg bot-av"><span>😎</span></div>
      <p>${L('Переписка с Саньком удаляется через сутки, а то, что он запомнил, хранится всегда. Можно стереть любой факт.', 'Базар с Саньком стирается через сутки, а что он запомнил — с ним навсегда. Можешь стереть что хочешь.')}</p></div>
      ${d.facts.length ? `<div class="info-list">${d.facts.map((f, i) => `<div class="action-row mem-row" style="animation-delay:${i * 40}ms">🧠<span class="grow">${esc(f.fact)}</span><button class="icon-btn" data-forget="${f.id}" title="Забыть">${ic('delete', 20)}</button></div>`).join('')}</div>
      <div class="info-list"><button class="action-row danger" id="mem-all">${ic('delete')}<span class="grow">Забыть всё</span></button></div>`
    : `<div class="empty"><div class="big">🤷‍♂️</div>Пока ничего не запомнил.<br>Скажи ему «запомни, что…»</div>`}`;
    $$('[data-forget]', body).forEach((b) => b.onclick = async () => { b.closest('.mem-row').classList.add('poof-row'); await api(`/api/assistant/memory/${b.dataset.forget}`, { method: 'DELETE' }); setTimeout(draw, 300); });
    $('#mem-all', body)?.addEventListener('click', async () => { if (await confirmBox('Санёк забудет всё о тебе. Точно?', 'Забыть')) { await api('/api/assistant/memory/all', { method: 'DELETE' }); fx('snow'); draw(); } });
  };
  draw();
}

// ─────────── Уведомления ───────────
const NP = window.Capacitor?.Plugins?.NmsPush;
NP?.addListener?.('open', (d) => d?.chatId && openChat(Number(d.chatId)));
navigator.serviceWorker?.addEventListener?.('message', (e) => { if (e.data?.type === 'open-chat' && e.data.chatId) openChat(Number(e.data.chatId)); });
function b64u(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const raw = atob((str + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
}
// Уведомления, когда приложение закрыто: Android — фоновый сервис, браузер — Web Push
async function setupPush() {
  if (!S.token) return;
  if (!settings.notify || !settings.bgNotify) return disablePush();
  if (isNative) {
    if (!NP) return;
    try {
      await NP.start({ server: SERVER || location.origin, token: S.token });
      if (!localStorage.getItem('nms_batt_asked')) {
        const r = await NP.batteryStatus();
        if (!r.ignoring) {
          localStorage.setItem('nms_batt_asked', '1');
          toast('', { html: `<div style="font-size:26px">🔔</div><div class="tb"><div class="tn">${L('Чтобы сообщения приходили сразу', 'Чтоб малявы долетали сразу')}</div><div class="tt">Нажмите и разрешите работу в фоне</div></div>`, onClick: () => NP.requestBattery(), time: 9000 });
        }
      }
    } catch (e) { console.warn('NmsPush', e); }
    return;
  }
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    if (Notification.permission !== 'granted') return;
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await api('/api/push/key');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    }
    await api('/api/push/subscribe', { body: { subscription: sub.toJSON() } });
  } catch (e) { console.warn('push', e); }
}
async function disablePush() {
  if (isNative) { if (NP) await NP.stop().catch(() => {}); return; }
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      if (S.token) await api('/api/push/unsubscribe', { body: { endpoint: sub.endpoint } }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch { /* ignore */ }
}
// выбор эффекта для сообщения (удерживать кнопку отправки)
function openFxPicker() {
  closeMenus();
  const btn = $('#send-btn'); if (!btn) return;
  const r = btn.getBoundingClientRect();
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const m = document.createElement('div'); m.className = 'menu fx-menu';
  m.innerHTML = `<div class="fx-title">${L('Отправить с эффектом', 'Отправить с понтом')}</div>` + NMSFx.LIST.map(([k, e, n], i) =>
    `<button data-fx-pick="${k}" style="animation-delay:${i * 35}ms"><span class="fx-e">${e}</span><span>${n}</span></button>`).join('');
  layer.append(bd, m);
  const mr = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(r.right - mr.width, innerWidth - mr.width - 8)) + 'px';
  m.style.top = Math.max(8, r.top - mr.height - 10) + 'px';
  m.style.transformOrigin = 'bottom right';
  bd.onclick = closeMenus; bd.oncontextmenu = (e) => { e.preventDefault(); closeMenus(); };
  $$('[data-fx-pick]', m).forEach((b) => b.onclick = () => { closeMenus(); S.nextEffect = b.dataset.fxPick; submitInput(); });
}
async function requestNotify(force) {
  if (!settings.notify) return;
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (isNative && LN) { try { await LN.requestPermissions(); } catch { /* ignore */ } return; }
  if ('Notification' in window && Notification.permission === 'default' && (force || true)) {
    try { await Notification.requestPermission(); } catch { /* ignore */ }
  }
}
let notifId = 1;
function notifyMessage(m) {
  const c = S.chats.get(m.chatId); if (!c) return;
  const visible = document.visibilityState === 'visible' && document.hasFocus();
  if (S.current === m.chatId && visible) { play(authorOf(m).bot || c.peer?.bot ? 'bot' : 'inchat'); return; }
  if (c.muted) return;
  // приложение свёрнуто — уведомление покажет нативный фоновый сервис (со своим звуком)
  if (!visible && isNative && NP && settings.notify && settings.bgNotify) return;
  play(visible ? 'incoming' : 'notify'); vibrate([20, 60, 20]);
  const author = authorOf(m);
  const title = c.type === 'private' ? author.name : chatTitle(c);
  const body = (c.type === 'group' ? author.name + ': ' : '') + previewText(m);
  if (visible) {
    toast('', {
      html: `${avatarHtml(chatAvatarObj(c), 'sm')}<div class="tb"><div class="tn">${esc(title)}</div><div class="tt">${esc(body)}</div></div>`,
      onClick: () => openChat(m.chatId), time: 4000,
    });
    return;
  }
  if (!settings.notify) return;
  const LN = window.Capacitor?.Plugins?.LocalNotifications;
  if (isNative && LN) {
    LN.schedule({ notifications: [{ id: notifId++, title, body, extra: { chatId: m.chatId } }] }).catch(() => {});
    return;
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body, icon: 'icons/icon-512.png', tag: `chat${m.chatId}` });
      n.onclick = () => { window.focus(); openChat(m.chatId); n.close(); };
    } catch { /* ignore */ }
  }
}
if (window.Capacitor?.Plugins?.LocalNotifications) {
  window.Capacitor.Plugins.LocalNotifications.addListener?.('localNotificationActionPerformed', (a) => {
    const id = a?.notification?.extra?.chatId; if (id) openChat(Number(id));
  });
}

document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') markRead(); });
window.addEventListener('focus', () => markRead());
setInterval(() => { if (S.current) { const c = S.chats.get(S.current); if (c?.type === 'private') renderChatHead(); } }, 60e3);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('.menu', layer)) return closeMenus();
  if ($('.emoji-panel')) return closeEmoji();
  if ($('.modal-wrap, .drawer, .viewer', layer)) return popBack();
  if (S.current && !S.edit && !S.reply) popBack();
});

// ═══════════════════════ v6: опросы, кружки, звонки, истории, уровни, статусы, обои, PIN, голос Санька ═══════════════════════
const BUILD = Number(window.NMS_BUILD || 0);
const LV = [['🐣', 'Новенький'], ['🤝', 'Свой'], ['😎', 'Пацан'], ['🎩', 'Уважаемый'], ['👑', 'Авторитет района'], ['🏆', 'Легенда района']];
const lvl = (n) => LV[Math.max(0, Math.min(LV.length - 1, (n || 1) - 1))];
const lvlChip = (u) => (u && u.level && !u.bot ? `<span class="lvl-chip" title="${esc(lvl(u.level)[1])}">${lvl(u.level)[0]} ${u.level}</span>` : '');
const stEmo = (u) => (u?.statusEmoji ? `<span class="st-emo" title="${esc(u.statusText || '')}">${esc(u.statusEmoji)}</span>` : '');

// ─────────── Опросы ───────────
function myVotes(p) { return new Set(p.votes.map((v, k) => (v.includes(S.me.id) ? k : -1)).filter((k) => k >= 0)); }
function pollHtml(m) {
  const p = m.poll; if (!p) return '';
  const total = new Set(p.votes.flat()).size;
  const my = myVotes(p); const voted = my.size > 0;
  const quiz = p.quiz !== null && p.quiz !== undefined;
  return `<div class="poll" data-poll="${m.id}">
    <div class="poll-q">${esc(p.question)}</div>
    <div class="poll-k">${quiz ? '🧠 Викторина' : p.multi ? '📊 Опрос · можно несколько' : '📊 Опрос'}</div>
    ${p.options.map((o, i) => {
    const n = p.votes[i].length; const pct = total ? Math.round((n * 100) / total) : 0;
    const right = quiz && voted && i === p.quiz; const wrong = quiz && voted && my.has(i) && i !== p.quiz;
    return `<button class="poll-o ${my.has(i) ? 'mine' : ''} ${voted ? 'shown' : ''} ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}" data-opt="${i}">
        <span class="po-bar" style="width:${voted ? pct : 0}%"></span><span class="po-check">${right ? '✓' : wrong ? '✕' : my.has(i) ? '✓' : ''}</span>
        <span class="po-t">${esc(o)}</span>${voted ? `<span class="po-p">${pct}%</span>` : ''}</button>`;
  }).join('')}
    <div class="poll-f">${total} ${plural(total, 'голос', 'голоса', 'голосов')}</div></div>`;
}
function votePoll(mid, i) {
  const m = findMsg(mid); if (!m?.poll || m.pending) return;
  const p = m.poll; const my = myVotes(p);
  const quiz = p.quiz !== null && p.quiz !== undefined;
  if (quiz && my.size) return toast('Ответ в викторине уже принят');
  let opts;
  if (p.multi) { if (my.has(i)) my.delete(i); else my.add(i); opts = [...my]; } else opts = my.has(i) ? [] : [i];
  vibrate(10); play('pop');
  S.socket.emit('poll:vote', { id: m.id, options: opts }, (r) => {
    if (!r.ok) return toast(r.error);
    if (r.correct === true) { fx('confetti'); play('levelup'); toast(L('Верно! 🎉', 'В точку, красава! 🎉')); }
    else if (r.correct === false) { play('error'); vibrate([30, 40, 30]); toast(L('Неверно 😅', 'Мимо, братан 😅')); }
  });
}
function openPollCreator() {
  const w = modal(L('Новый опрос', 'Опросить район'), `
    <div class="field"><input id="pq" placeholder=" " maxlength="300"><label>Вопрос</label></div>
    <div class="section-title" style="margin:6px 4px">Варианты ответа</div>
    <div id="popts"></div>
    <button class="action-row" id="padd" style="color:var(--accent);border-radius:12px">${ic('plus')}<span class="grow">Добавить вариант</span></button>
    <div class="info-list" style="margin-top:10px">
      <button class="action-row" id="pmulti">${ic('checks')}<span class="grow">Несколько ответов</span><span class="switch"></span></button>
      <button class="action-row" id="pquiz">🧠<span class="grow">Викторина (один верный ответ)</span><span class="switch"></span></button>
    </div><div id="pquiz-hint" class="hint" style="display:none;padding:6px 6px 0;color:var(--text-2);font-size:13px">Отметьте кружком верный вариант</div>`, {
    width: 460, foot: '<button class="btn secondary" data-close>Отмена</button><button class="btn" id="psend">Отправить</button>',
  });
  const opts = ['', ''];
  let multi = false; let quiz = false; let correct = 0;
  const draw = () => {
    $('#popts', w).innerHTML = opts.map((o, i) => `<div class="popt">${quiz ? `<button class="pradio ${correct === i ? 'on' : ''}" data-r="${i}"></button>` : ''}
      <input data-i="${i}" value="${esc(o)}" placeholder="Вариант ${i + 1}" maxlength="100">${opts.length > 2 ? `<button class="icon-btn" data-x="${i}">${ic('close', 18)}</button>` : ''}</div>`).join('');
    $$('[data-i]', w).forEach((inp) => inp.oninput = () => { opts[Number(inp.dataset.i)] = inp.value; });
    $$('[data-x]', w).forEach((b) => b.onclick = () => { opts.splice(Number(b.dataset.x), 1); if (correct >= opts.length) correct = 0; draw(); });
    $$('[data-r]', w).forEach((b) => b.onclick = () => { correct = Number(b.dataset.r); draw(); });
    $('#padd', w).style.display = opts.length >= 10 ? 'none' : '';
    $('#pquiz-hint', w).style.display = quiz ? '' : 'none';
  };
  draw();
  setTimeout(() => $('#pq', w).focus(), 100);
  $('#padd', w).onclick = () => { opts.push(''); draw(); $$('[data-i]', w).pop()?.focus(); };
  $('#pmulti', w).onclick = (e) => { multi = !multi; if (multi) { quiz = false; $('#pquiz .switch', w).classList.remove('on'); } $('.switch', e.currentTarget).classList.toggle('on', multi); draw(); };
  $('#pquiz', w).onclick = (e) => { quiz = !quiz; if (quiz) { multi = false; $('#pmulti .switch', w).classList.remove('on'); } $('.switch', e.currentTarget).classList.toggle('on', quiz); draw(); };
  $('#psend', w).onclick = () => {
    const q = $('#pq', w).value.trim();
    const list = opts.map((o) => o.trim());
    if (!q) return toast('Напишите вопрос');
    if (list.filter(Boolean).length < 2) return toast('Нужно минимум 2 варианта');
    const clean = list.filter(Boolean);
    const qz = quiz ? clean.indexOf(list[correct]) : null;
    if (quiz && qz < 0) return toast('Выберите верный вариант');
    sendMessage({ type: 'poll', text: q, options: clean, multi, quiz: qz, poll: { question: q, options: clean, multi, quiz: qz, votes: clean.map(() => []) } });
    w.close();
  };
}

// ─────────── Видеокружки ───────────
async function openCircleRecorder() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Запись видео не поддерживается');
  const chatId = S.current;
  let facing = 'user'; let stream;
  const getStream = () => navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 480 }, height: { ideal: 480 } }, audio: { echoCancellation: true, noiseSuppression: true } });
  try { stream = await getStream(); } catch { return toast('Нет доступа к камере'); }
  const ov = document.createElement('div'); ov.className = 'circle-rec';
  ov.innerHTML = `<div class="cr-top"><button class="icon-btn" id="cr-close">${ic('close')}</button><span id="cr-t">${L('Видеокружок', 'Кружок для своих')}</span><button class="icon-btn" id="cr-flip">🔄</button></div>
    <div class="cr-circle"><video id="cr-v" autoplay muted playsinline></video><svg class="cr-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/></svg></div>
    <div class="cr-hint" id="cr-hint">Нажмите, чтобы начать запись · до 60 секунд</div>
    <div class="cr-btns"><button class="cr-rec" id="cr-rec"><span></span></button></div>`;
  layer.append(ov);
  const v = $('#cr-v', ov); v.srcObject = stream;
  let rec = null; let chunks = []; let started = 0; let timer = null; let closed = false;
  const stopAll = () => { stream.getTracks().forEach((t) => t.stop()); clearInterval(timer); };
  const close = () => { if (closed) return; closed = true; stopAll(); ov.classList.add('out'); setTimeout(() => ov.remove(), 250); };
  pushBack(close);
  $('#cr-close', ov).onclick = () => { if (rec) rec.onstop = null; rec?.state === 'recording' && rec.stop(); popBack(); };
  $('#cr-flip', ov).onclick = async () => {
    if (rec) return;
    facing = facing === 'user' ? 'environment' : 'user';
    stream.getTracks().forEach((t) => t.stop());
    try { stream = await getStream(); v.srcObject = stream; v.classList.toggle('mirror', facing === 'user'); } catch { toast('Не удалось переключить камеру'); }
  };
  v.classList.add('mirror');
  const ring = $('.cr-ring circle', ov); const C = 2 * Math.PI * 48;
  ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C;
  $('#cr-rec', ov).onclick = () => {
    if (!rec) {
      const mime = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
      rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 900000 });
      chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.start(250); started = Date.now(); vibrate(30); play('record');
      ov.classList.add('recording'); $('#cr-hint', ov).textContent = 'Нажмите ещё раз, чтобы отправить';
      timer = setInterval(() => {
        const sec = (Date.now() - started) / 1000;
        $('#cr-t', ov).textContent = fmtDur(sec);
        ring.style.strokeDashoffset = C * (1 - Math.min(1, sec / 60));
        if (Date.now() % 2500 < 120) S.socket?.emit('typing', { chatId, kind: 'recording' });
        if (sec >= 60) $('#cr-rec', ov).click();
      }, 100);
      return;
    }
    const duration = (Date.now() - started) / 1000;
    const type = rec.mimeType || 'video/webm';
    rec.onstop = async () => {
      popBack();
      if (duration < 1) return toast('Слишком короткий кружок');
      const blob = new Blob(chunks, { type });
      const ext = /mp4/.test(type) ? 'mp4' : 'webm';
      const pm = addPending(chatId, { type: 'circle', fileUrl: URL.createObjectURL(blob), duration, progress: 0 });
      try {
        const up = await upload(blob, (p) => { pm.progress = p; if (S.current === chatId) renderMessages(); }, `circle.${ext}`);
        delete pm.progress;
        sendMessage({ type: 'circle', fileUrl: up.url, fileSize: up.size, duration }, pm);
      } catch (e) { const l = S.msgs.get(chatId); l.splice(l.indexOf(pm), 1); renderMessages(); toast(e.message); }
    };
    rec.stop();
  };
}
function circleHtml(m) {
  return `<div class="circle-msg" data-circle="${m.id}"><video src="${esc(src(m.fileUrl))}" muted loop autoplay playsinline preload="metadata"></video>
    <svg class="c-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/></svg>
    ${m.progress !== undefined ? `<div class="upload-progress">${ring(m.progress)}</div>` : ''}
    <span class="c-dur">${fmtDur(m.duration)}</span><span class="c-snd">${ic('volume', 16)}</span></div>`;
}
function bindCircle(el) {
  const v = $('video', el); const C = 2 * Math.PI * 48; const circle = $('.c-ring circle', el);
  circle.style.strokeDasharray = C; circle.style.strokeDashoffset = C;
  el.onclick = (e) => {
    e.stopPropagation();
    const on = el.classList.contains('playing');
    $$('.circle-msg.playing').forEach((x) => { if (x !== el) { x.classList.remove('playing'); const xv = $('video', x); xv.muted = true; xv.loop = true; xv.play().catch(() => {}); } });
    if (on) { el.classList.remove('playing'); v.muted = true; v.loop = true; circle.style.strokeDashoffset = C; return; }
    if (player.id) { player.audio.pause(); }
    el.classList.add('playing'); v.muted = false; v.loop = false; v.currentTime = 0; v.play().catch(() => {});
  };
  v.ontimeupdate = () => {
    if (!el.classList.contains('playing') || !v.duration || !isFinite(v.duration)) return;
    circle.style.strokeDashoffset = C * (1 - v.currentTime / v.duration);
    $('.c-dur', el).textContent = fmtDur(v.duration - v.currentTime);
  };
  v.onended = () => { el.classList.remove('playing'); v.muted = true; v.loop = true; v.play().catch(() => {}); circle.style.strokeDashoffset = C; };
}

// ─────────── Звонки (WebRTC) ───────────
let CALL = null; let loopAudio = null;
function loopSound(n) {
  stopLoop();
  if (!settings.sounds && n !== 'ring') return;
  const a = new Audio(`sounds/${n}.mp3`); a.loop = true; a.volume = n === 'ring' ? 0.9 : 0.45;
  a.play().catch(() => {}); loopAudio = a;
}
function stopLoop() { if (loopAudio) { loopAudio.pause(); loopAudio = null; } }
function getMedia(video, facing = 'user') {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: video ? { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } } : false,
  });
}
async function startCall(chatId, video) {
  if (CALL) return toast('Вы уже в звонке');
  const c = S.chats.get(chatId); if (!c?.peer) return;
  if (c.peer.bot) return toast('Санёк трубку не берёт — пиши ему 😉');
  if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return toast('Звонки не поддерживаются на этом устройстве');
  let local;
  try { local = await getMedia(video); } catch { return toast(video ? 'Нет доступа к камере или микрофону' : 'Нет доступа к микрофону'); }
  CALL = { id: null, chatId, peer: c.peer, video, role: 'caller', state: 'calling', local, facing: 'user', queue: [] };
  renderCall(); loopSound('ringback');
  S.socket.emit('call:start', { chatId, video }, (r) => {
    if (!r.ok) { play('error'); toast(r.error); return endCallLocal(); }
    if (!CALL) return S.socket.emit('call:end', { callId: r.callId });
    CALL.id = r.callId; CALL.ice = r.iceServers;
  });
}
function makePC() {
  const pc = new RTCPeerConnection({ iceServers: CALL.ice || [{ urls: 'stun:stun.l.google.com:19302' }] });
  CALL.pc = pc;
  CALL.local.getTracks().forEach((t) => pc.addTrack(t, CALL.local));
  pc.onicecandidate = (e) => { if (e.candidate && CALL) S.socket.emit('call:signal', { callId: CALL.id, data: { candidate: e.candidate.toJSON() } }); };
  pc.ontrack = (e) => {
    if (!CALL) return;
    CALL.remote = e.streams[0];
    const rv = $('#call-remote'); if (rv) { rv.srcObject = CALL.remote; rv.play?.().catch(() => {}); }
  };
  pc.onconnectionstatechange = () => {
    if (!CALL) return;
    const st = pc.connectionState;
    if (st === 'connected' && CALL.state !== 'active') {
      CALL.state = 'active'; CALL.startedAt = Date.now(); stopLoop(); play('connected'); vibrate(40);
      CALL.tick = setInterval(updateCallStatus, 1000); renderCall();
    }
    if (st === 'failed') { toast('Не удалось соединиться 😕'); hangup(); }
  };
  return pc;
}
async function onSignal({ callId, data }) {
  if (!CALL || CALL.id !== callId || !CALL.pc) return;
  const pc = CALL.pc;
  try {
    if (data.sdp) {
      await pc.setRemoteDescription(data.sdp);
      for (const c of CALL.queue.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (data.sdp.type === 'offer') {
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        S.socket.emit('call:signal', { callId, data: { sdp: pc.localDescription.toJSON() } });
      }
    } else if (data.candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {}); else CALL.queue.push(data.candidate);
    }
  } catch (e) { console.warn('call signal', e); }
}
function onIncoming(d) {
  if (CALL) return S.socket.emit('call:decline', { callId: d.callId });
  CALL = { id: d.callId, chatId: d.chatId, peer: d.from, video: d.video, role: 'callee', state: 'incoming', queue: [], facing: 'user' };
  renderCall(); loopSound('ring'); vibrate([400, 200, 400, 200, 400]);
  if (document.visibilityState !== 'visible' && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification(d.from.name, { body: d.video ? '📹 Входящий видеозвонок' : '📞 Входящий звонок', icon: 'icons/icon-512.png', tag: 'call' }); } catch { /* ignore */ }
  }
}
async function acceptCall() {
  if (!CALL || CALL.state !== 'incoming') return;
  stopLoop();
  try { CALL.local = await getMedia(CALL.video); } catch { toast('Нет доступа к микрофону' + (CALL.video ? ' или камере' : '')); return declineCall(); }
  CALL.state = 'connecting'; renderCall();
  S.socket.emit('call:accept', { callId: CALL.id }, (r) => {
    if (!r.ok) { toast(r.error); return endCallLocal(); }
    CALL.ice = r.iceServers; makePC();
  });
}
async function onAccepted({ callId }) {
  if (!CALL || CALL.id !== callId) return;
  CALL.state = 'connecting'; stopLoop(); renderCall();
  const pc = makePC();
  const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
  S.socket.emit('call:signal', { callId, data: { sdp: pc.localDescription.toJSON() } });
}
function declineCall() { if (CALL) S.socket.emit('call:decline', { callId: CALL.id }); endCallLocal(); }
function hangup() { if (CALL?.id) S.socket.emit('call:end', { callId: CALL.id }); endCallLocal(); }
function endCallLocal(text) {
  if (!CALL) return;
  const c = CALL; CALL = null;
  stopLoop(); clearInterval(c.tick);
  c.local?.getTracks().forEach((t) => t.stop());
  try { c.pc?.close(); } catch { /* ignore */ }
  play('hangup');
  const el = $('.call-screen');
  if (el) { if (text) $('#call-st', el).textContent = text; el.classList.add('out'); setTimeout(() => el.remove(), text ? 900 : 300); }
}
function onEnded({ callId, status }) {
  if (!CALL || CALL.id !== callId) return;
  const t = { declined: 'Звонок отклонён', missed: 'Нет ответа', busy: 'Занято', elsewhere: 'Ответили на другом устройстве', cancelled: 'Звонок отменён' }[status] || 'Звонок завершён';
  endCallLocal(t);
}
function updateCallStatus() {
  const el = $('#call-st'); if (!el || !CALL) return;
  el.textContent = CALL.state === 'active' ? fmtDur((Date.now() - CALL.startedAt) / 1000)
    : CALL.state === 'incoming' ? (CALL.video ? L('Входящий видеозвонок', 'Видеозвонок от своего') : L('Входящий звонок', 'Звонит свой'))
      : CALL.state === 'connecting' ? 'Соединение…' : L('Звоним…', 'Набираем…');
}
function renderCall() {
  if (!CALL) return;
  let el = $('.call-screen');
  if (!el) { el = document.createElement('div'); el.className = 'call-screen'; layer.append(el); }
  const v = CALL.video; const inc = CALL.state === 'incoming';
  el.classList.toggle('video', v); el.classList.toggle('active', CALL.state === 'active');
  el.innerHTML = `
    ${v ? '<video id="call-remote" autoplay playsinline></video>' : '<audio id="call-remote" autoplay></audio>'}
    <div class="call-bg"></div>
    <div class="call-info"><div class="call-av ${CALL.state !== 'active' ? 'pulse' : ''}">${avatarHtml(CALL.peer, 'lg')}</div>
      <div class="call-name">${esc(CALL.peer.name)}</div><div class="call-st" id="call-st"></div></div>
    ${v && CALL.local ? '<video id="call-local" class="mirror" autoplay muted playsinline></video>' : ''}
    <div class="call-btns">${inc
    ? `<button class="cb red" id="cb-decline">${ic('close', 30)}<span>Отклонить</span></button><button class="cb green" id="cb-accept">${ic(v ? 'videocam' : 'phone', 30)}<span>Ответить</span></button>`
    : `<button class="cb ${CALL.muted ? 'on' : ''}" id="cb-mute">${ic(CALL.muted ? 'micOff' : 'mic', 26)}<span>${CALL.muted ? 'Вкл. микрофон' : 'Микрофон'}</span></button>
       ${v ? `<button class="cb ${CALL.camOff ? 'on' : ''}" id="cb-cam">${ic(CALL.camOff ? 'videocamOff' : 'videocam', 26)}<span>Камера</span></button><button class="cb" id="cb-flip"><i class="cbi">🔄</i><span>Повернуть</span></button>` : ''}
       <button class="cb red" id="cb-end">${ic('callEnd', 30)}<span>Завершить</span></button>`}</div>`;
  updateCallStatus();
  if (CALL.remote) { const rv = $('#call-remote', el); rv.srcObject = CALL.remote; }
  const lv = $('#call-local', el); if (lv) lv.srcObject = CALL.local;
  $('#cb-accept', el)?.addEventListener('click', acceptCall);
  $('#cb-decline', el)?.addEventListener('click', declineCall);
  $('#cb-end', el)?.addEventListener('click', hangup);
  $('#cb-mute', el)?.addEventListener('click', () => { CALL.muted = !CALL.muted; CALL.local.getAudioTracks().forEach((t) => t.enabled = !CALL.muted); renderCall(); });
  $('#cb-cam', el)?.addEventListener('click', () => { CALL.camOff = !CALL.camOff; CALL.local.getVideoTracks().forEach((t) => t.enabled = !CALL.camOff); renderCall(); });
  $('#cb-flip', el)?.addEventListener('click', async () => {
    try {
      CALL.facing = CALL.facing === 'user' ? 'environment' : 'user';
      const s2 = await navigator.mediaDevices.getUserMedia({ video: { facingMode: CALL.facing } });
      const nt = s2.getVideoTracks()[0];
      const sender = CALL.pc?.getSenders().find((x) => x.track?.kind === 'video');
      await sender?.replaceTrack(nt);
      CALL.local.getVideoTracks().forEach((t) => { t.stop(); CALL.local.removeTrack(t); });
      CALL.local.addTrack(nt); renderCall(); $('#call-local')?.classList.toggle('mirror', CALL.facing === 'user');
    } catch { toast('Не удалось переключить камеру'); }
  });
}
function callMsgHtml(m) {
  const cm = m.meta || {}; const out = m.userId === S.me.id;
  const missed = !out && (cm.status === 'missed' || cm.status === 'cancelled');
  const label = cm.status === 'done' ? (out ? 'Исходящий' : 'Входящий')
    : cm.status === 'busy' ? 'Занято' : cm.status === 'declined' ? 'Отклонённый' : out ? 'Отменённый' : 'Пропущенный';
  return `<button class="call-msg ${missed ? 'missed' : ''}" data-callback="${cm.video ? 1 : 0}"><span class="cm-ic">${ic(cm.video ? 'videocam' : 'phone', 22)}</span>
    <span><span class="cm-t">${label} ${cm.video ? 'видеозвонок' : 'звонок'}</span><span class="cm-s">${out ? '↗' : '↙'} ${hm(m.createdAt)}${cm.duration ? ` · ${fmtDur(cm.duration)}` : ''}</span></span></button>`;
}

// ─────────── Истории ───────────
S.stories = [];
const STORY_BG = ['linear-gradient(135deg,#ff6a88,#a95fd1)', 'linear-gradient(135deg,#2193b0,#6dd5ed)', 'linear-gradient(135deg,#f7971e,#ffd200)', 'linear-gradient(135deg,#134e5e,#71b280)', 'linear-gradient(135deg,#0f0c29,#302b63)', 'linear-gradient(135deg,#ee0979,#ff6a00)'];
async function loadStories() {
  try { S.stories = await api('/api/stories'); } catch { S.stories = []; }
  renderStories();
}
function renderStories() {
  const el = $('#stories'); if (!el) return;
  const show = !S.query && !S.showArchive && S.folder === 'all';
  el.classList.toggle('hide', !show);
  if (!show) return;
  const mine = S.stories.find((g) => g.user.id === S.me.id);
  const others = S.stories.filter((g) => g.user.id !== S.me.id);
  el.innerHTML = `<button class="story-it me ${mine ? 'has' : ''}" data-su="${S.me.id}"><span class="s-ring ${mine ? '' : 'none'}">${avatarHtml(S.me, 'sm')}</span>${mine ? '' : `<span class="s-plus">${ic('plus', 16)}</span>`}<span class="s-n">${L('Моя история', 'Моё')}</span></button>`
    + others.map((g, i) => `<button class="story-it" data-su="${g.user.id}" style="animation-delay:${i * 40}ms"><span class="s-ring ${g.allSeen ? 'seen' : ''}">${avatarHtml(g.user, 'sm')}</span><span class="s-n">${esc(g.user.name.split(' ')[0])}</span></button>`).join('');
  $$('[data-su]', el).forEach((b) => {
    const uid = Number(b.dataset.su);
    b.onclick = () => { if (uid === S.me.id && !mine) return addStory(); openStories(uid); };
    if (uid === S.me.id) { b.oncontextmenu = (e) => { e.preventDefault(); addStory(); }; longPress(b, () => addStory()); }
  });
}
function addStory() {
  const b = $('.story-it.me'); const r = b ? b.getBoundingClientRect() : { left: 20, bottom: 120 };
  showMenu([
    ['Фото или видео', 'image', async () => {
      const f = await pickFile('image/*,video/*'); if (!f) return;
      if (f.size > 25 * 1024 * 1024) return toast('Файл больше 25 МБ');
      const isVid = /^video\//.test(f.type);
      toast('Загружаю историю…');
      try {
        const blob = isVid ? f : await resizeImage(f, 1440);
        const up = await upload(blob, null, isVid ? f.name : 'story.jpg');
        await api('/api/stories', { body: { type: isVid ? 'video' : 'image', fileUrl: up.url } });
        play('story'); fx('stars'); toast(L('История опубликована ✨', 'История на районе ✨')); loadStories();
      } catch (e) { toast(e.message); }
    }],
    ['Текстовая история', 'text', async () => {
      const t = await promptBox('Текстовая история', 'Что у тебя нового?'); if (!t?.trim()) return;
      try { await api('/api/stories', { body: { type: 'text', text: t.trim(), color: Math.floor(Math.random() * STORY_BG.length) } }); play('story'); fx('stars'); loadStories(); } catch (e) { toast(e.message); }
    }],
  ], r.left + 10, r.bottom + 4);
}
function openStories(uid) {
  const groups = S.stories; let gi = groups.findIndex((g) => g.user.id === uid); if (gi < 0) return;
  let si = Math.max(0, groups[gi].stories.findIndex((s) => !s.seen)); if (si < 0) si = 0;
  const v = document.createElement('div'); v.className = 'story-viewer';
  layer.append(v); play('story');
  let timer = null; let start = 0; let dur = 5000; let paused = false; let elapsed = 0; let closed = false;
  const close = () => { if (closed) return; closed = true; cancelAnimationFrame(timer); v.classList.add('out'); setTimeout(() => v.remove(), 250); loadStories(); };
  pushBack(close);
  const next = () => { const g = groups[gi]; if (si < g.stories.length - 1) si++; else if (gi < groups.length - 1) { gi++; si = 0; } else return popBack(); show(); };
  const prev = () => { if (si > 0) si--; else if (gi > 0) { gi--; si = groups[gi].stories.length - 1; } show(); };
  const tick = () => {
    if (closed) return;
    if (!paused) {
      const p = Math.min(1, (elapsed + (performance.now() - start)) / dur);
      const bar = $('.sv-bars i.cur b', v); if (bar) bar.style.width = (p * 100) + '%';
      if (p >= 1) return next();
    }
    timer = requestAnimationFrame(tick);
  };
  const show = () => {
    cancelAnimationFrame(timer);
    const g = groups[gi]; const s = g.stories[si]; const own = g.user.id === S.me.id;
    v.innerHTML = `<div class="sv-bars">${g.stories.map((_, k) => `<i class="${k < si ? 'done' : k === si ? 'cur' : ''}"><b></b></i>`).join('')}</div>
      <div class="sv-head">${avatarHtml(g.user, 'sm')}<div><div class="n">${esc(own ? 'Моя история' : g.user.name)}</div><div class="t">${listTime(s.createdAt)}</div></div><span style="flex:1"></span>
      ${own ? `<button class="icon-btn" id="sv-del">${ic('delete')}</button>` : ''}<button class="icon-btn" id="sv-close">${ic('close')}</button></div>
      <div class="sv-body">${s.type === 'image' ? `<img src="${esc(src(s.fileUrl))}" alt="">` : s.type === 'video' ? `<video src="${esc(src(s.fileUrl))}" autoplay playsinline></video>`
      : `<div class="sv-text" style="background:${STORY_BG[s.color % STORY_BG.length]}"><div>${formatText(s.text)}</div></div>`}</div>
      <div class="sv-tap l"></div><div class="sv-tap r"></div>
      <div class="sv-foot">${own ? `<button class="sv-views" id="sv-views">${ic('eye', 20)} ${s.views || 0} ${plural(s.views || 0, 'просмотр', 'просмотра', 'просмотров')}</button>`
      : ['❤️', '🔥', '😂', '😮', '👏', '🤝'].map((e) => `<button class="sv-re" data-e="${e}">${e}</button>`).join('')}</div>`;
    elapsed = 0; start = performance.now(); paused = false; dur = 5000;
    if (!own && !s.seen) { s.seen = true; api(`/api/stories/${s.id}/view`, { body: {} }).catch(() => {}); }
    const vid = $('video', v);
    if (vid) { dur = 15000; vid.onloadedmetadata = () => { dur = Math.min(30, vid.duration || 15) * 1000; }; }
    const img = $('.sv-body img', v); if (img) { paused = true; img.onload = () => { paused = false; start = performance.now(); }; img.onerror = () => { paused = false; }; }
    $('#sv-close', v).onclick = () => popBack();
    $('#sv-del', v)?.addEventListener('click', async () => {
      paused = true;
      if (!await confirmBox('Удалить историю?', 'Удалить')) { paused = false; start = performance.now(); return; }
      try { await api(`/api/stories/${s.id}`, { method: 'DELETE' }); g.stories.splice(si, 1); if (!g.stories.length) return popBack(); si = Math.min(si, g.stories.length - 1); show(); } catch (e) { toast(e.message); }
    });
    $('#sv-views', v)?.addEventListener('click', async () => {
      pause();
      const list = await api(`/api/stories/${s.id}/views`).catch(() => []);
      const w = modal('Просмотры', list.length ? list.map((x) => `<div class="user-pick">${avatarHtml(x.user, 'sm')}<div class="info"><div class="n">${esc(x.user.name)}</div><div class="s">${listTime(x.at)}</div></div><span style="font-size:22px">${x.emoji ? esc(x.emoji) : ''}</span></div>`).join('') : '<div class="empty"><div class="big">👀</div>Пока никто не смотрел</div>', { onClose: () => resume() });
      void w;
    });
    $$('.sv-re', v).forEach((b) => b.onclick = (e) => {
      e.stopPropagation();
      api(`/api/stories/${s.id}/view`, { body: { emoji: b.dataset.e } }).catch(() => {});
      NMSFx?.burst(e.clientX, e.clientY, b.dataset.e, 12); play('reaction'); vibrate(10);
    });
    $('.sv-tap.l', v).onclick = prev; $('.sv-tap.r', v).onclick = next;
    timer = requestAnimationFrame(tick);
  };
  const pause = () => { if (paused) return; paused = true; elapsed += performance.now() - start; $('video', v)?.pause(); };
  const resume = () => { if (!paused) return; paused = false; start = performance.now(); $('video', v)?.play().catch(() => {}); };
  v.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; v.__pd = setTimeout(pause, 200); });
  v.addEventListener('pointerup', () => { clearTimeout(v.__pd); resume(); });
  let ty = null;
  v.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  v.addEventListener('touchend', (e) => { if (ty !== null && e.changedTouches[0].clientY - ty > 90) popBack(); ty = null; });
  show();
}

// ─────────── Уровни и достижения ───────────
async function openAchievements() {
  const w = modal(L('Уровень и достижения', 'Авторитет и ачивки'), '<div style="padding:30px;display:grid;place-items:center"><div class="spinner"></div></div>', { width: 460 });
  const body = $('.modal-body', w);
  let d; try { d = await api('/api/me/achievements'); } catch (e) { body.innerHTML = esc(e.message); return; }
  const pct = d.next ? Math.round(((d.xp - d.from) * 100) / (d.next - d.from)) : 100;
  body.innerHTML = `<div class="lvl-card"><div class="lvl-big">${d.emoji}</div><div class="lvl-title">${esc(d.title)}</div><div class="lvl-sub">Уровень ${d.level} · ${d.xp} XP</div>
    <div class="lvl-bar"><b style="width:0%"></b></div><div class="lvl-sub">${d.next ? `До следующего уровня: ${d.next - d.xp} XP` : 'Максимальный уровень — ты легенда! 🏆'}</div></div>
    <div class="section-title">Достижения · ${d.list.filter((a) => a.got).length}/${d.list.length}</div>
    <div class="ach-grid">${d.list.map((a, i) => `<div class="ach ${a.got ? 'got' : ''}" style="animation-delay:${i * 35}ms"><div class="ae">${a.emoji}</div><div class="at">${esc(a.title)}</div><div class="ad">${esc(a.desc)}</div></div>`).join('')}</div>
    <div class="section-title">Уровни</div><div class="info-list">${d.levels.map((l, i) => `<div class="info-row" style="${i + 1 === d.level ? 'color:var(--accent);font-weight:700' : ''}"><span style="font-size:22px">${l.emoji}</span><div><div class="v">${esc(l.title)}</div><div class="k">от ${l.xp} XP</div></div></div>`).join('')}</div>
    <p style="color:var(--text-2);font-size:13px;padding:8px 6px">Опыт даётся за сообщения, опросы, истории, звонки, друзей и достижения.</p>`;
  setTimeout(() => { const b = $('.lvl-bar b', body); if (b) b.style.width = pct + '%'; }, 80);
}
function onLevelUp(d) {
  S.me.level = d.level; S.me.xp = d.xp;
  play('levelup'); fx('fireworks'); vibrate([30, 50, 30, 50, 60]);
  toast('', { html: `<div style="font-size:32px">${d.emoji}</div><div class="tb"><div class="tn">${L('Новый уровень!', 'Поднялся на районе!')}</div><div class="tt">Уровень ${d.level}: ${esc(d.title)}</div></div>`, onClick: openAchievements, time: 6000 });
}
function onAchievement(a) {
  play('levelup'); fx('stars');
  toast('', { html: `<div style="font-size:30px">${a.emoji}</div><div class="tb"><div class="tn">Достижение: ${esc(a.title)}</div><div class="tt">${esc(a.desc)} · +10 XP</div></div>`, onClick: openAchievements, time: 5000 });
}

// ─────────── Статус ───────────
function openStatus() {
  const EM = ['😎', '🔥', '💤', '🎮', '📚', '💼', '🏋️', '🎧', '🚗', '🍕', '❤️', '🤒', '🏖️', '🎉', '🤫', '⚽', '🎬', '✈️', '🛠️', '🧠'];
  const PRE = [['📚', L('На учёбе', 'На парах')], ['💼', 'Работаю'], ['💤', 'Сплю'], ['🤫', 'Не беспокоить'], ['🏋️', 'В качалке'], ['😎', 'На районе'], ['🎮', 'Играю'], ['🚗', 'В дороге']];
  let emoji = S.me.statusEmoji || '';
  const w = modal(L('Мой статус', 'Чем занят'), `
    <div class="st-preview"><span id="st-e">${esc(emoji || '🙂')}</span><input id="st-t" maxlength="70" placeholder="${L('Что у вас происходит?', 'Чё делаешь?')}" value="${esc(S.me.statusText || '')}"></div>
    <div class="emo-grid">${EM.map((e) => `<button data-em="${e}" class="${e === emoji ? 'on' : ''}">${e}</button>`).join('')}</div>
    <div class="section-title">Быстрый выбор</div>
    <div class="chips">${PRE.map(([e, t]) => `<button class="chip" data-pe="${e}" data-pt="${esc(t)}">${e} ${esc(t)}</button>`).join('')}</div>`, {
    width: 420, foot: '<button class="btn secondary" id="st-clear">Очистить</button><button class="btn" id="st-save">Сохранить</button>',
  });
  const sel = (e) => { emoji = e; $('#st-e', w).textContent = e || '🙂'; $$('[data-em]', w).forEach((b) => b.classList.toggle('on', b.dataset.em === e)); };
  $$('[data-em]', w).forEach((b) => b.onclick = () => { sel(b.dataset.em); play('pop'); });
  $$('[data-pe]', w).forEach((b) => b.onclick = () => { sel(b.dataset.pe); $('#st-t', w).value = b.dataset.pt; });
  const save = async (e, t) => {
    try { S.me = { ...S.me, ...(await api('/api/me', { method: 'PATCH', body: { statusEmoji: e, statusText: t } })) }; toast(e || t ? 'Статус обновлён ✨' : 'Статус очищен'); w.close(); }
    catch (er) { toast(er.message); }
  };
  $('#st-save', w).onclick = () => save(emoji || ($('#st-t', w).value.trim() ? '💬' : ''), $('#st-t', w).value.trim());
  $('#st-clear', w).onclick = () => save('', '');
}

// ─────────── Исчезающие сообщения ───────────
const TTL_OPTS = [[0, 'Выключено'], [30, '30 секунд'], [300, '5 минут'], [3600, '1 час'], [86400, '1 день'], [604800, '1 неделя']];
function ttlShort(s) { return { 30: '30с', 300: '5м', 3600: '1ч', 86400: '1д', 604800: '1н' }[s] || ''; }
function openTtl(chatId) {
  const c = S.chats.get(chatId); if (!c) return;
  const w = modal(L('Исчезающие сообщения', 'Самоуничтожение'), `<p style="color:var(--text-2);margin:0 4px 12px;line-height:1.45">Новые сообщения в этом чате будут сами удаляться у всех через выбранное время.</p>
    <div class="info-list">${TTL_OPTS.map(([v, n]) => `<button class="action-row" data-ttl="${v}">⏱<span class="grow">${n}</span>${(c.ttl || 0) === v ? ic('check', 22) : ''}</button>`).join('')}</div>`, { width: 400 });
  $$('[data-ttl]', w).forEach((b) => b.onclick = async () => {
    try { await api(`/api/chats/${chatId}/ttl`, { body: { ttl: Number(b.dataset.ttl) } }); w.close(); if (Number(b.dataset.ttl)) fx('fire'); } catch (e) { toast(e.message); }
  });
}
function onRemove({ chatId, ids }) {
  const list = S.msgs.get(chatId); if (!list) return;
  const set = new Set(ids);
  if (S.current === chatId && settings.effects) {
    let any = false;
    ids.forEach((id) => { const row = $(`.msg-row[data-id="${id}"]`); if (row) { row.classList.add('poof'); any = true; } });
    if (any) { setTimeout(() => { S.msgs.set(chatId, (S.msgs.get(chatId) || []).filter((m) => !set.has(m.id))); renderMessages(); }, 420); return; }
  }
  S.msgs.set(chatId, list.filter((m) => !set.has(m.id)));
  if (S.current === chatId) renderMessages();
}

// ─────────── Обои ───────────
const WALLS = [['', 'Обычные'], ['sunset', 'Закат'], ['ocean', 'Океан'], ['forest', 'Лес'], ['night', 'Ночь'], ['neon', 'Неон'], ['candy', 'Конфета'], ['gold', 'Золото'], ['mint', 'Мята'], ['brick', 'Кирпич'], ['dots', 'Точки'], ['space', 'Космос']];
const wpKey = (id) => `nms_wp_${id}`;
function wallOf(id) { return localStorage.getItem(wpKey(id)) ?? localStorage.getItem('nms_wp_all') ?? ''; }
function applyWall() { const bg = $('#chat-area .chat-bg'); if (bg && S.current) bg.dataset.wp = wallOf(S.current); }
function openWallpapers(chatId) {
  const cur = wallOf(chatId);
  const w = modal('Обои чата', `<div class="wp-grid">${WALLS.map(([k, n]) => `<button class="wp ${k === cur ? 'on' : ''}" data-wp="${k}"><span class="chat-bg" data-wp="${k}"></span><b>${n}</b></button>`).join('')}</div>
    <button class="action-row" id="wp-all" style="border-radius:12px;margin-top:10px">${ic('palette')}<span class="grow">Применить ко всем чатам</span><span class="switch"></span></button>`, { width: 480 });
  let all = false;
  $('#wp-all', w).onclick = (e) => { all = !all; $('.switch', e.currentTarget).classList.toggle('on', all); };
  $$('[data-wp]', w).forEach((b) => b.tagName === 'BUTTON' && (b.onclick = () => {
    const k = b.dataset.wp;
    if (all) { localStorage.setItem('nms_wp_all', k); Object.keys(localStorage).filter((x) => x.startsWith('nms_wp_') && x !== 'nms_wp_all').forEach((x) => localStorage.removeItem(x)); }
    else localStorage.setItem(wpKey(chatId), k);
    applyWall(); play('pop'); w.close();
  }));
}

// ─────────── Код-пароль (PIN) ───────────
async function sha(s) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  catch { return btoa(unescape(encodeURIComponent(s))); }
}
const pinSet = () => !!localStorage.getItem('nms_pin');
function pinPad(title, onDone, opts = {}) {
  const el = document.createElement('div'); el.className = 'lock-screen' + (opts.modal ? ' modal-lock' : '');
  el.innerHTML = `<div class="lk-logo"><div class="logo-big"><span>Н</span></div></div><div class="lk-t">${esc(title)}</div>
    <div class="lk-dots">${'<i></i>'.repeat(4)}</div>
    <div class="lk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join('')}<button data-x="cancel" class="lk-s">${opts.cancel ? 'Отмена' : opts.forgot ? 'Забыл?' : ''}</button><button data-n="0">0</button><button data-x="del" class="lk-s">⌫</button></div>`;
  (opts.modal ? layer : document.body).append(el);
  let code = '';
  const dots = () => $$('.lk-dots i', el).forEach((d, i) => d.classList.toggle('on', i < code.length));
  const api2 = {
    el, close: () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); },
    shake: () => { code = ''; dots(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); vibrate([40, 40, 40]); play('error'); },
    title: (t) => { $('.lk-t', el).textContent = t; code = ''; dots(); },
  };
  $$('[data-n]', el).forEach((b) => b.onclick = () => {
    if (code.length >= 4) return;
    code += b.dataset.n; dots(); vibrate(8);
    if (code.length === 4) setTimeout(() => onDone(code, api2), 120);
  });
  $('[data-x="del"]', el).onclick = () => { code = code.slice(0, -1); dots(); };
  $('[data-x="cancel"]', el).onclick = () => { if (opts.cancel) api2.close(); else if (opts.forgot) opts.forgot(); };
  const key = (e) => { if (!document.body.contains(el)) return document.removeEventListener('keydown', key); if (/^\d$/.test(e.key)) $(`[data-n="${e.key}"]`, el)?.click(); if (e.key === 'Backspace') $('[data-x="del"]', el).click(); };
  document.addEventListener('keydown', key);
  return api2;
}
let locked = false;
function lockApp() {
  if (!pinSet() || locked) return;
  locked = true;
  pinPad(L('Введите код-пароль', 'Код от хаты'), async (code, p) => {
    if (await sha('nms:' + code) === localStorage.getItem('nms_pin')) { locked = false; p.close(); play('pop'); } else p.shake();
  }, { forgot: async () => { if (await confirmBox('Сбросить код можно только выйдя из аккаунта. Выйти?', 'Выйти')) { localStorage.removeItem('nms_pin'); logout(); } } });
}
function setupPin() {
  if (pinSet()) {
    showMenu([
      ['Сменить код-пароль', 'lock', () => { localStorage.removeItem('nms_pin'); setupPin(); }],
      ['Выключить код-пароль', 'close', () => { localStorage.removeItem('nms_pin'); toast('Код-пароль выключен'); }, true],
    ], innerWidth / 2 - 120, innerHeight / 2 - 60);
    return;
  }
  let first = null;
  pinPad('Придумайте код из 4 цифр', async (code, p) => {
    if (!first) { first = code; p.title('Повторите код'); return; }
    if (code !== first) { first = null; p.shake(); p.title('Не совпало. Придумайте код'); return; }
    localStorage.setItem('nms_pin', await sha('nms:' + code)); p.close(); toast(L('Код-пароль включён 🔒', 'Хата на замке 🔒')); fx('stars');
  }, { modal: true, cancel: true });
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 60 * 1000 && S.me) lockApp();
});

// ─────────── Обновление приложения ───────────
async function checkUpdate(manual) {
  if (!isNative && !manual) return;
  let r; try { r = await api('/api/app/latest'); } catch (e) { if (manual) toast(e.message); return; }
  if (!r?.build) { if (manual) toast('Не удалось проверить обновления'); return; }
  if (!isNative) { if (manual) toast(`Последняя версия приложения: №${r.build}. Веб-версия всегда свежая ✅`); return; }
  if (r.build <= BUILD) { if (manual) toast(L('У вас последняя версия ✅', 'Всё свежак, обновлять нечего ✅')); return; }
  if (!manual && localStorage.getItem('nms_skip_build') === String(r.build)) return;
  const el = $('#update-bar'); if (!el) return;
  el.innerHTML = `<div class="upd">🚀<div class="grow"><b>${L('Доступно обновление', 'Завезли обнову')} №${r.build}</b><span>Нажмите, чтобы скачать APK</span></div><button class="icon-btn" id="upd-x">${ic('close', 18)}</button></div>`;
  $('.upd', el).onclick = (e) => {
    if (e.target.closest('#upd-x')) { localStorage.setItem('nms_skip_build', String(r.build)); el.innerHTML = ''; return; }
    openExternal(r.url); toast('Скачивание началось — откройте файл и установите поверх 👍', { time: 6000 });
  };
}
function openExternal(url) {
  if (NP?.openUrl) return NP.openUrl({ url }).catch(() => window.open(url, '_blank'));
  window.open(url, '_blank');
}

// ─────────── Тема по времени суток ───────────
function timeOfDay() { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'morning' : h < 17 ? 'day' : h < 22 ? 'evening' : 'night'; }
function applyTod() { document.documentElement.dataset.tod = settings.tod ? timeOfDay() : ''; }
setInterval(applyTod, 5 * 60 * 1000);

// ─────────── Санёк: перевод, пересказ, голос ───────────
S.translations = new Map();
async function translateMsg(m) {
  toast('Санёк переводит… 🌐');
  try {
    const lang = /[а-яё]/i.test(m.text) ? 'английский' : 'русский';
    const r = await api('/api/assistant/translate', { body: { messageId: m.id, lang } });
    S.translations.set(m.id, r.text); renderMessages(); play('pop');
  } catch (e) { toast(e.message); }
}
async function summarizeChat(chatId) {
  const w = modal(L('Краткий пересказ', 'Санёк, чё было?'), `<div class="sum-load"><div class="avatar lg bot-av"><span>😎</span></div><div>Санёк читает переписку<span class="dots"><i></i><i></i><i></i></span></div></div>`, { width: 460 });
  const body = $('.modal-body', w);
  play('botthink');
  try {
    const r = await api('/api/assistant/summary', { body: { chatId } });
    body.innerHTML = `<div class="sum-head"><div class="avatar sm bot-av"><span>😎</span></div><b>Санёк</b></div><div class="sum-text">${formatText(r.text)}</div>`;
    play('bot');
  } catch (e) { body.innerHTML = `<div class="empty"><div class="big">🤷‍♂️</div>${esc(e.message)}</div>`; }
}
function plainForSpeech(t) { return String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/[*_`#>]/g, '').replace(/https?:\/\/\S+/g, 'ссылка').replace(/\p{Extended_Pictographic}/gu, ''); }
let speakingId = null;
function speak(text, id) {
  const t = plainForSpeech(text).trim(); if (!t) return;
  if (speakingId === id && id != null) { stopSpeak(); return; }
  stopSpeak(); speakingId = id ?? null;
  if (NP?.speak) { NP.speak({ text: t, lang: 'ru-RU' }).catch(() => toast('Озвучка недоступна')).finally(() => { if (speakingId === id) speakingId = null; }); return; }
  if (!window.speechSynthesis) return toast('Озвучка не поддерживается');
  const u = new SpeechSynthesisUtterance(t); u.lang = 'ru-RU'; u.rate = 1.05; u.pitch = 0.9;
  const voice = speechSynthesis.getVoices().find((v) => /ru/i.test(v.lang) && /male|дмитр|юр|pavel|maxim/i.test(v.name)) || speechSynthesis.getVoices().find((v) => /ru/i.test(v.lang));
  if (voice) u.voice = voice;
  u.onend = () => { speakingId = null; };
  speechSynthesis.speak(u);
}
function stopSpeak() { speakingId = null; try { NP?.stopSpeak?.(); } catch { /* ignore */ } try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } }
NP?.addListener?.('partial', (d) => { const el = $('#dict-t'); if (el && d?.text) el.textContent = d.text; });
function canDictate() { return !!(NP?.listen || window.SpeechRecognition || window.webkitSpeechRecognition); }
function listen() {
  if (NP?.listen) return NP.listen({ lang: 'ru-RU' }).then((r) => r?.text || '');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return Promise.reject(new Error('Распознавание речи не поддерживается'));
  return new Promise((res, rej) => {
    const r = new SR(); r.lang = 'ru-RU'; r.interimResults = true; r.maxAlternatives = 1;
    let final = '';
    r.onresult = (e) => { let t = ''; for (const x of e.results) t += x[0].transcript; final = t; const el = $('#dict-t'); if (el) el.textContent = t || 'Говорите…'; };
    r.onerror = (e) => rej(new Error(e.error === 'not-allowed' ? 'Нет доступа к микрофону' : 'Не расслышал'));
    r.onend = () => res(final);
    r.start(); S.__sr = r;
  });
}
async function startDictation() {
  const row = $('#comp-row'); if (!row || S.dictating) return;
  if (!canDictate()) return toast('Голосовой ввод не поддерживается на этом устройстве');
  S.dictating = true; stopSpeak();
  row.dataset.html = row.innerHTML;
  row.innerHTML = `<div class="rec-bar dict"><span class="rec-dot"></span><span class="t" id="dict-t">${L('Говорите…', 'Говори, Санёк слушает…')}</span><button class="cancel" id="dict-x">Отмена</button></div>`;
  $('#send-btn').classList.add('recording');
  let cancelled = false;
  $('#dict-x').onclick = () => { cancelled = true; try { S.__sr?.abort(); } catch { /* ignore */ } try { NP?.stopListen?.(); } catch { /* ignore */ } };
  play('record'); vibrate(20);
  try {
    const text = (await listen()).trim();
    S.dictating = false; renderComposer();
    if (cancelled) return;
    if (!text) return toast('Ничего не расслышал 🤷‍♂️');
    S.voiceMode = true;
    sendMessage({ type: 'text', text });
  } catch (e) { S.dictating = false; renderComposer(); if (!cancelled) toast(e.message); }
}

// ─────────── События сокета (v6) ───────────
function bindExtraSocket(s) {
  s.on('message:remove', onRemove);
  s.on('xp:level', onLevelUp);
  s.on('achievement', onAchievement);
  s.on('stories:update', () => loadStories());
  s.on('story:reaction', ({ emoji, from }) => {
    play('reaction');
    toast('', { html: `${avatarHtml(from, 'sm')}<div class="tb"><div class="tn">${esc(from.name)}</div><div class="tt">отреагировал(а) на вашу историю ${esc(emoji)}</div></div>`, time: 4000 });
  });
  s.on('call:incoming', onIncoming);
  s.on('call:accepted', onAccepted);
  s.on('call:signal', onSignal);
  s.on('call:ended', onEnded);
  s.on('disconnect', () => { if (CALL && CALL.state !== 'active') endCallLocal('Связь потеряна'); });
}

// ─────────── Старт ───────────
(async () => {
  try { S.config = await api('/api/config'); } catch { /* ignore */ }
  if (S.token) startApp(); else renderAuth();
})();
})();
