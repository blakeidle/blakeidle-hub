"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

// Simple original 16x16 marks. fill/stroke use currentColor so teal CSS still applies.
const ICONS = {
  "house": '<path fill="currentColor" d="M8 1.6 1.5 7.2V14h4.2V9.4h4.6V14H14.5V7.2L8 1.6z"/>',
  "bars": '<path fill="currentColor" d="M2 3.2h12v1.6H2zm0 4h12v1.6H2zm0 4h12v1.6H2z"/>',
  "newspaper": '<path fill="currentColor" d="M2 3h9.5A1.5 1.5 0 0 1 13 4.5V13H3.5A1.5 1.5 0 0 1 2 11.5V3zm11 2h1.5v7.2A1.8 1.8 0 0 1 12.7 14H4v-1.2h8.2c.4 0 .8-.4.8-.8V5zM4 5.2h6.2V6.6H4V5.2zm0 2.4h6.2V9H4V7.6zm0 2.4h4.2v1.4H4V10z"/>',
  "x-twitter": '<path fill="currentColor" d="M9.3 7.1 13.8 2h-1.5L8.6 6.2 5.7 2H2.2l4.7 6.8L2.2 14h1.5l3.9-4.5L10.4 14h3.5L9.3 7.1zm-1.4 1.6-.5-.7L3.3 3.1h1.7l2.8 4 .5.7 3.8 5.4h-1.7L7.9 8.7z"/>',
  "link": '<path fill="currentColor" d="M6.4 9.6 5.3 10.7a2.4 2.4 0 0 1-3.4-3.4L4.3 4.9a2.4 2.4 0 0 1 3.4 0l.4.4-1.1 1.1-.4-.4a.9.9 0 0 0-1.2 0L3 8.4a.9.9 0 1 0 1.2 1.2l1.1-1.1 1.1 1.1zm3.2-3.2 1.1-1.1a2.4 2.4 0 1 1 3.4 3.4l-2.4 2.4a2.4 2.4 0 0 1-3.4 0l-.4-.4 1.1-1.1.4.4a.9.9 0 0 0 1.2 0L13 7.6a.9.9 0 1 0-1.2-1.2L10.7 7.5 9.6 6.4z"/>',
  "diagram-project": '<path fill="currentColor" d="M2 2h4v4H2V2zm8 0h4v4h-4V2zM5 10h4v4H5v-4zM6 6v1.5h4V6h1.5v3H9.2L8 10.2 6.8 9H4.5V6H6z"/>',
  "circle-dot": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm0 1.6A4.9 4.9 0 1 1 8 12.9 4.9 4.9 0 0 1 8 3.1zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  "circle-question": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm0 10.7a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8zM9.6 7.4c0 .7-.4 1.1-1 1.5-.4.3-.6.5-.6.9H6.5c0-1 .5-1.5 1.1-1.9.4-.3.6-.5.6-.9 0-.5-.4-.8-1-.8s-1 .3-1.1.9H4.6C4.8 5.8 5.8 5 7.2 5c1.5 0 2.4.9 2.4 2.4z"/>',
  "hammer": '<path fill="currentColor" d="M9.2 2.2 13.8 6l-1.3 1.3-1.5-1.3-5.7 5.7-1.6-1.6 5.7-5.7-1.5-1.4L9.2 2.2zM3.2 12.2l1.6 1.6-1.1 1.1-1.6-1.6 1.1-1.1z"/>',
  "right-left": '<path fill="currentColor" d="M4.2 3.2 1.5 6l2.7 2.8 1.1-1.1L4.1 6.5H14V5H4.1l1.2-1.2-1.1-1.1zm7.6 5.2 1.1 1.1-1.2 1.2H2v1.5h9.9l-1.2 1.2 1.1 1.1L14.5 11l-2.7-2.6z"/>',
  "cubes": '<path fill="currentColor" d="M8 1.4 3.2 3.8v4.6L8 10.8l4.8-2.4V3.8L8 1.4zM4.6 4.6 8 2.9l3.4 1.7L8 6.3 4.6 4.6zM2 9.2l4.2 2.1v3.3L2 12.5V9.2zm12 0v3.3l-4.2 2.1v-3.3L14 9.2z"/>',
  "flask": '<path fill="currentColor" d="M6 1.5h4v1.4h-.6v3.3l3.3 6.2A1.6 1.6 0 0 1 11.3 15H4.7a1.6 1.6 0 0 1-1.4-2.6l3.3-6.2V2.9H6V1.5zm1.5 5.2L5 12.2h6L8.5 6.7h-1z"/>',
  "weight-hanging": '<path fill="currentColor" d="M8 1.5a2 2 0 0 1 2 2V5h2.2L14 14.5H2L3.8 5H6V3.5a2 2 0 0 1 2-2zm0 1.5a.5.5 0 0 0-.5.5V5h1V3.5A.5.5 0 0 0 8 3z"/>',
  "share-nodes": '<path fill="currentColor" d="M12 1.8a2.2 2.2 0 1 1-1.6 3.7L6.7 7.6a2.2 2.2 0 0 1 0 .8l3.7 2.1A2.2 2.2 0 1 1 9.8 12L6.1 9.9a2.2 2.2 0 1 1 0-3.8L9.8 4A2.2 2.2 0 0 1 12 1.8z"/>',
  "gears": '<path fill="currentColor" d="M6.2 1.6h1.6l.3 1.3 1.1.5 1.2-.7 1.1 1.1-.7 1.2.5 1.1 1.3.3v1.6l-1.3.3-.5 1.1.7 1.2-1.1 1.1-1.2-.7-1.1.5-.3 1.3H6.2l-.3-1.3-1.1-.5-1.2.7-1.1-1.1.7-1.2-.5-1.1L1.4 8.4V6.8l1.3-.3.5-1.1-.7-1.2 1.1-1.1 1.2.7 1.1-.5.3-1.3zM7 5.4A1.6 1.6 0 1 0 7 8.6 1.6 1.6 0 0 0 7 5.4zm5.4 4.2.9.2.2.9.8.3.8-.5.8.8-.5.8.3.8.9.2v1.1l-.9.2-.3.8.5.8-.8.8-.8-.5-.8.3-.2.9h-1.1l-.2-.9-.8-.3-.8.5-.8-.8.5-.8-.3-.8-.9-.2v-1.1l.9-.2.3-.8-.5-.8.8-.8.8.5.8-.3.2-.9z"/>',
  "gear": '<path fill="currentColor" d="M6.6 1.5h2.8l.4 1.8 1.4.6 1.6-.9 2 2-.9 1.6.6 1.4 1.8.4v2.8l-1.8.4-.6 1.4.9 1.6-2 2-1.6-.9-1.4.6-.4 1.8H6.6l-.4-1.8-1.4-.6-1.6.9-2-2 .9-1.6-.6-1.4L1.7 9.2V6.4l1.8-.4.6-1.4-.9-1.6 2-2 1.6.9 1.4-.6.4-1.8zM8 5.6A2.4 2.4 0 1 0 8 10.4 2.4 2.4 0 0 0 8 5.6z"/>',
  "sitemap": '<path fill="currentColor" d="M6.5 1.5h3V4H8.8v2H13v1.5h1.5v3H11V7.5h1.2V7H8.8v.5H10v3H6V7.5h1.2V7H3.8v.5H5v3H1.5v-3H3V6h4.2V4H6.5V1.5z"/>',
  "table": '<path fill="currentColor" d="M2 2.5h12V14H2V2.5zM3.4 4v2.2h3.4V4H3.4zm4.8 0v2.2h4.4V4H8.2zM3.4 7.6v2.2h3.4V7.6H3.4zm4.8 0v2.2h4.4V7.6H8.2zM3.4 11.2V13h3.4v-1.8H3.4zm4.8 0V13h4.4v-1.8H8.2z"/>',
  "palette": '<path fill="currentColor" d="M8 1.6A6.4 6.4 0 0 0 1.6 8c0 2.4 1.5 3.4 2.8 3.4.6 0 1-.3 1.2-.8.2-.4.1-.9-.2-1.2-.3-.4-.2-1 .3-1.2.4-.2.9 0 1.2.3.8.8 2.2.7 3.2-.2A6.4 6.4 0 0 0 8 1.6zM5 6.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm3-1.6a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm3 1.6a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM5.8 9.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>',
  "file-lines": '<path fill="currentColor" d="M4 1.5h5.2L13 5.3V14.5H4V1.5zm5 1.2V5.4h2.7L9 2.7zM5.6 7.2h5.2v1.2H5.6V7.2zm0 2.4h5.2v1.2H5.6V9.6zm0 2.4h3.6v1.2H5.6V12z"/>',
  "file-contract": '<path fill="currentColor" d="M4 1.5h5.2L13 5.3V14.5H4V1.5zm5 1.2V5.4h2.7L9 2.7zM5.6 7.4h5.2v1.2H5.6V7.4zm0 2.4h3.4v1.2H5.6V9.8zm4.6 1.6 1.1 1.1 2.1-2.1.9.9-3 3-2-2 .9-.9z"/>',
  "file-shield": '<path fill="currentColor" d="M3.5 1.5h5.2L12.5 5.3V8l-1.5.6V5.4H8.2V2.7H5v10.6h3.1l.7 1.2H3.5V1.5zm8.2 7.2 2.3.9v2.1c0 1.6-1 2.8-2.3 3.4-1.3-.6-2.3-1.8-2.3-3.4V9.6l2.3-.9z"/>',
  "clapperboard": '<path fill="currentColor" d="M2 5.2 13.6 3l.4 2.1L2.4 7.3 2 5.2zm.4 3.2h11.2V14H2.4V8.4zM4 4.4l1.6 1.7 1.5-2.2L8.7 5.6 10.2 3.4l1.6 1.7"/>',
  "coins": '<path fill="currentColor" d="M6.2 2.8c2.6 0 4.6 1.1 4.6 2.5S8.8 7.8 6.2 7.8 1.6 6.7 1.6 5.3 3.6 2.8 6.2 2.8zM1.6 6.6v1.5c0 1.4 2 2.5 4.6 2.5.4 0 .8 0 1.2-.1A3.4 3.4 0 0 1 6.8 9c-2.3-.2-4.2-1.1-5.2-2.4zm8.2.4c2.4.2 4.2 1.2 4.2 2.5 0 1.4-2 2.5-4.6 2.5S4.8 10.9 4.8 9.5c0-.4.2-.8.5-1.1 1 .6 2.4 1 3.9 1.1.2 0 .4 0 .6-.1z"/>',
  "table-cells": '<path fill="currentColor" d="M2 2h5.2v5.2H2V2zm6.8 0H14v5.2H8.8V2zM2 8.8h5.2V14H2V8.8zm6.8 0H14V14H8.8V8.8z"/>',
  "chart-line": '<path fill="currentColor" d="M2 13.2h12v1.3H2v-1.3zm1.2-1.8 2.6-3.2 2.2 1.8 3.4-4.6 1.2.9-4.3 5.8-2.2-1.8-1.8 2.2-1.1-1.1z"/>',
  "timeline": '<path fill="currentColor" d="M3.2 2h1.6v12H3.2V2zm3.2 1.4h7.2v1.5H6.4V3.4zm0 3.6h5.4v1.5H6.4V7zm0 3.6h7.2v1.5H6.4v-1.5z"/>',
  "rotate": '<path fill="currentColor" d="M8 2.2A5.8 5.8 0 0 1 13.6 7H12A4.2 4.2 0 0 0 8 3.8 4.2 4.2 0 0 0 3.8 8H2.2A5.8 5.8 0 0 1 8 2.2zm5.8 6.8A5.8 5.8 0 0 1 8 13.8 5.8 5.8 0 0 1 2.4 9H4a4.2 4.2 0 0 0 4 4.2A4.2 4.2 0 0 0 12.2 9h1.6zM13.2 2.4v3.4H9.8l1.3-1.3A4.8 4.8 0 0 0 8 3.4V2c1.5 0 2.9.5 4 1.4l1.2-1z"/>',
  "moon": '<path fill="currentColor" d="M9.4 1.8A6.4 6.4 0 1 0 14.2 11 5.2 5.2 0 0 1 9.4 1.8z"/>',
  "tree": '<path fill="currentColor" d="M8 1.4 4.2 6.2h1.5L3.2 9.6h2.2L3 13h4.2v1.6h1.6V13H13l-2.4-3.4h2.2L10.3 6.2h1.5L8 1.4z"/>',
  "scale-balanced": '<path fill="currentColor" d="M7.3 1.6h1.4v2.1H13v1.4H8.7v8.2h2.6V15H4.7v-1.7h2.6V5.1H3V3.7h4.3V1.6zM3.4 6.2 1.5 10h3.8L3.4 6.2zm9.2 0L10.7 10h3.8l-1.9-3.8z"/>',
  "layer-group": '<path fill="currentColor" d="M8 1.6 1.8 4.6 8 7.6l6.2-3L8 1.6zM2.4 7.4 1.8 7.7 8 10.7l6.2-3-.6-.3L8 9.8 2.4 7.4zm0 3L1.8 10.7 8 13.7l6.2-3-.6-.3L8 12.8 2.4 10.4z"/>',
  "clock": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm0 1.6A4.9 4.9 0 1 1 8 12.9 4.9 4.9 0 0 1 8 3.1zM7.3 4.6h1.4v3.3l2.3 1.4-.7 1.2-3-1.8V4.6z"/>',
  "industry": '<path fill="currentColor" d="M2 14.2V7.4l3.2 2V7.4L8.4 9.4V4.2H11V7l3-1.6v8.8H2zm2.2-2.2h1.6v1.4H4.2V12zm3.2 0h1.6v1.4H7.4V12zm3.2 0H12v1.4h-1.4V12z"/>',
  "landmark": '<path fill="currentColor" d="M8 1.5 1.8 4.6V6h12.4V4.6L8 1.5zM3 7.2h1.6V12H3V7.2zm4.2 0h1.6V12H7.2V7.2zm4.2 0H13V12h-1.6V7.2zM2 13.2h12V15H2v-1.8z"/>',
  "check-double": '<path fill="currentColor" d="M6.4 11.4 2.6 7.6l1.1-1.1 2.7 2.7 5.3-5.3 1.1 1.1-6.4 6.4zm3.3.2 1.1-1.1 1.1 1.1 3.2-3.2 1.1 1.1-4.3 4.3-2.2-2.2z"/>',
  "bolt": '<path fill="currentColor" d="M9.2 1.4 3.4 8.8h3.4L6.2 14.6l6.4-8.2H9.1L9.2 1.4z"/>',
  "location-dot": '<path fill="currentColor" d="M8 1.5A4.7 4.7 0 0 0 3.3 6.2C3.3 9.6 8 14.5 8 14.5s4.7-4.9 4.7-8.3A4.7 4.7 0 0 0 8 1.5zm0 6.4A1.7 1.7 0 1 1 8 4.5a1.7 1.7 0 0 1 0 3.4z"/>',
  "network-wired": '<path fill="currentColor" d="M6.2 1.6h3.6V4H8.8v1.6h4.4V8H14.5v3.2H11V8h1.2V7.2H8.8V8H10v3.2H6V8h1.2V7.2H3.8V8H5v3.2H1.5V8H2.8V5.6h4.4V4H6.2V1.6z"/>',
  "border-all": '<path fill="currentColor" d="M2 2h12v12H2V2zm1.5 1.5v3.7h3.7V3.5H3.5zm5.3 0v3.7h3.7V3.5H8.8zM3.5 8.8v3.7h3.7V8.8H3.5zm5.3 0v3.7h3.7V8.8H8.8z"/>',
  "film": '<path fill="currentColor" d="M2 2.5h12V14H2V2.5zM3.4 4v1.6h1.6V4H3.4zm7.6 0v1.6H12.6V4H11zm-7.6 3.2v1.6h1.6V7.2H3.4zm7.6 0v1.6H12.6V7.2H11zM3.4 10.4V12h1.6v-1.6H3.4zm7.6 0V12H12.6v-1.6H11zM6.2 4.8h3.6v6.4H6.2V4.8z"/>',
  "calendar-week": '<path fill="currentColor" d="M4.2 1.6h1.4V3h4.8V1.6h1.4V3H14v11.4H2V3h2.2V1.6zM3.4 6.2v6.8h9.2V6.2H3.4zm1.2 1.4h2v1.6h-2V7.6zm3.2 0h2v1.6h-2V7.6zm3.2 0h1.6v1.6H11V7.6z"/>',
  "infinity": '<path fill="currentColor" d="M4.6 4.4A3.6 3.6 0 0 0 1 8a3.6 3.6 0 0 0 3.6 3.6c1.4 0 2.4-.8 3.4-2.1C9 10.8 10 11.6 11.4 11.6A3.6 3.6 0 0 0 15 8a3.6 3.6 0 0 0-3.6-3.6C10 4.4 9 5.2 8 6.5 7 5.2 6 4.4 4.6 4.4zm0 1.6c.8 0 1.5.6 2.4 1.8L6.2 9c-.8 1.1-1.5 1.6-2.4 1.6A2 2 0 0 1 2.6 8a2 2 0 0 1 2-2zm6.8 0A2 2 0 0 1 13.4 8a2 2 0 0 1-2 2c-.9 0-1.6-.5-2.4-1.6L8.2 7.8C9.1 6.6 9.8 6 10.6 6z"/>',
  "water": '<path fill="currentColor" d="M2 6.2c1.2 0 1.8.8 3 .8s1.8-.8 3-.8 1.8.8 3 .8 1.8-.8 3-.8v1.6c-1.2 0-1.8.8-3 .8s-1.8-.8-3-.8-1.8.8-3 .8-1.8-.8-3-.8V6.2zm0 3.4c1.2 0 1.8.8 3 .8s1.8-.8 3-.8 1.8.8 3 .8 1.8-.8 3-.8V11c-1.2 0-1.8.8-3 .8s-1.8-.8-3-.8-1.8.8-3 .8-1.8-.8-3-.8V9.6z"/>',
  "font": '<path fill="currentColor" d="M3.2 13.4 7.2 2.6h1.6l4 10.8h-1.8l-.9-2.6H5.9l-.9 2.6H3.2zm3.2-4h3.2L8 5.4 6.4 9.4z"/>',
  "globe": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zM3.3 7.3h2.2c.1-1.5.5-2.8 1.1-3.8A4.9 4.9 0 0 0 3.3 7.3zm3.8 0h1.8c-.1-1.8-.6-3.3-1.3-4.2-.7.9-1.2 2.4-1.3 4.2h.8zm2.6 0h2.2A4.9 4.9 0 0 0 9.4 3.5c.6 1 1 2.3 1.1 3.8h-.8zM3.3 8.7A4.9 4.9 0 0 0 6.6 12.5c-.6-1-1-2.3-1.1-3.8H3.3zm3.8 0c.1 1.8.6 3.3 1.3 4.2.7-.9 1.2-2.4 1.3-4.2H7.1zm2.6 0c-.1 1.5-.5 2.8-1.1 3.8a4.9 4.9 0 0 0 3.3-3.8h-2.2z"/>',
  "satellite": '<path fill="currentColor" d="M9.8 1.8 14.2 6.2l-1.2 1.2-1.1-1.1-1.6 1.6 2.3 2.3-1.2 1.2-2.3-2.3-1.3 1.3 1.1 1.1-1.2 1.2-4.4-4.4 1.2-1.2 1.1 1.1 1.3-1.3-2.3-2.3 1.2-1.2 2.3 2.3 1.6-1.6-1.1-1.1 1.2-1.2zM3.2 11.2l1.6 1.6-1.8 1.8-1.6-1.6 1.8-1.8z"/>',
  "folder-open": '<path fill="currentColor" d="M2 3.2h4.2L7.6 5H14v2.2H4.6L3.2 13H2V3.2zm3.2 4.6H15l-1.6 5.4H3.6l1.6-5.4z"/>',
  "book": '<path fill="currentColor" d="M3 2.2h8.6A1.4 1.4 0 0 1 13 3.6V14H4.2A1.2 1.2 0 0 1 3 12.8V2.2zm1.6 1.4v8.8h6.8V3.6H4.6z"/>',
  "music": '<path fill="currentColor" d="M12.6 2.2v8.3a2.3 2.3 0 1 1-1.5-2.2V5.1L6.4 6.3v5.2A2.3 2.3 0 1 1 4.9 9.4V4.4l7.7-2.2z"/>',
  "arrows-left-right": '<path fill="currentColor" d="M4.4 3.4 1.6 6.2l2.8 2.8 1.1-1.1L4.2 6.6H12v-1.5H4.2l1.3-1.3-1.1-1.1zm7.2 4.6 1.1 1.1-1.3 1.3H4v1.5h7.6l-1.3 1.3 1.1 1.1 2.8-2.8-2.8-2.8z"/>',
  "computer": '<path fill="currentColor" d="M2 2.6h12v8.2H9.2V12h2.2v1.4H4.6V12h2.2v-1.2H2V2.6zm1.5 1.5v5.2h9V4.1h-9z"/>',
  "brain": '<path fill="currentColor" d="M6.2 2.2A2.4 2.4 0 0 0 4 4.4c-.9.2-1.6 1-1.6 2 0 .5.2 1 .5 1.3-.4.4-.6.9-.6 1.5 0 1 .7 1.8 1.6 2 .1 1.2 1.1 2.1 2.3 2.1.4 0 .8-.1 1.1-.3V3.1c-.3-.5-.9-.9-1.5-.9H6.2zm3.6 0c-.6 0-1.2.4-1.5.9V13c.3.2.7.3 1.1.3 1.2 0 2.2-.9 2.3-2.1.9-.2 1.6-1 1.6-2 0-.6-.2-1.1-.6-1.5.3-.3.5-.8.5-1.3 0-1-.7-1.8-1.6-2A2.4 2.4 0 0 0 9.8 2.2z"/>',
  "compact-disc": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm0 4.2A2.3 2.3 0 1 1 8 10.3 2.3 2.3 0 0 1 8 5.7zm0 1.5A.8.8 0 1 0 8 8.8a.8.8 0 0 0 0-1.6z"/>',
  "headphones": '<path fill="currentColor" d="M8 2.2A5.6 5.6 0 0 0 2.4 7.8V12A1.8 1.8 0 0 0 4.2 13.8H5.4V8.6H4A4 4 0 0 1 12 8.6h-1.4v5.2h1.2A1.8 1.8 0 0 0 13.6 12V7.8A5.6 5.6 0 0 0 8 2.2z"/>',
  "sliders": '<path fill="currentColor" d="M3.2 2h1.5v4.1h1.2V7.6H4.7V14H3.2V7.6H2V6.1h1.2V2zm4.1 0h1.5v7.3H10V10.8H8.8V14H7.3v-3.2H6.1V9.3h1.2V2zm4.1 0H13v2.3h1.2v1.5H13V14h-1.5V5.8h-1.2V4.3h1.2V2z"/>',
  "comments": '<path fill="currentColor" d="M2 2.4h8.4A1.6 1.6 0 0 1 12 4v4.2A1.6 1.6 0 0 1 10.4 9.8H6.2L3.4 12V9.8H2A1.6 1.6 0 0 1 .4 8.2V4A1.6 1.6 0 0 1 2 2.4zm5.2 8.2H14A1.6 1.6 0 0 0 15.6 9V5.6h-1.5V9c0 .1-.1.2-.2.2H7.2v1.4z"/>',
  "plus": '<path fill="currentColor" d="M7.2 2.4h1.6v4.8H13.6v1.6H8.8v4.8H7.2V8.8H2.4V7.2h4.8V2.4z"/>',
  "arrow-right": '<path fill="currentColor" d="M8.6 2.8 13.8 8l-5.2 5.2-1.1-1.1L10.6 8.8H2.2V7.2h8.4L7.5 3.9l1.1-1.1z"/>',
  "pen-nib": '<path fill="currentColor" d="M10.8 1.8 14.2 5.2 7.4 12H4.2L3 10.8 10.8 1.8zM4.8 12.6 2 14.2l1.6-2.8 1.2 1.2z"/>',
  "wand-magic-sparkles": '<path fill="currentColor" d="M11.6 1.6 13 3l-1.2 1.2L10.4 2.8l1.2-1.2zM3.2 3.4l1.1 1.1L3.2 5.6 2.1 4.5 3.2 3.4zm9.6 6.2 1.1 1.1-1.1 1.1-1.1-1.1 1.1-1.1zM9.4 4.2l2.4 2.4-7.2 7.2-2.4-2.4 7.2-7.2z"/>',
  "circle-check": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm3.2 4.6L7.3 10.8 4.8 8.3l1.1-1.1 1.4 1.4 2.8-3.6 1.1.9z"/>',
  "pen": '<path fill="currentColor" d="M11.4 1.8 14.2 4.6 5.8 13H3v-2.8l8.4-8.4zM4.4 11.6h.8l6.6-6.6-.8-.8-6.6 6.6v.8z"/>',
  "rotate-left": '<path fill="currentColor" d="M8 2.2A5.8 5.8 0 0 0 2.4 7H4A4.2 4.2 0 0 1 8 3.8 4.2 4.2 0 0 1 12.2 8h1.6A5.8 5.8 0 0 0 8 2.2zM2.8 2.4v3.4H6.2L4.9 4.5A4.8 4.8 0 0 1 8 3.4V2C6.5 2 5.1 2.5 4 3.4L2.8 2.4zM2.2 9A5.8 5.8 0 0 0 8 13.8 5.8 5.8 0 0 0 13.6 9H12A4.2 4.2 0 0 1 8 12.2 4.2 4.2 0 0 1 3.8 9H2.2z"/>',
  "table-columns": '<path fill="currentColor" d="M2 2.5h12V14H2V2.5zM3.4 4v8.6h3.8V4H3.4zm5.4 0v8.6h3.8V4H8.8z"/>',
  "xmark": '<path fill="currentColor" d="M3.4 2.3 8 6.9l4.6-4.6 1.1 1.1L9.1 8l4.6 4.6-1.1 1.1L8 9.1l-4.6 4.6-1.1-1.1L6.9 8 2.3 3.4l1.1-1.1z"/>',
  "backward-step": '<path fill="currentColor" d="M3 3h1.6v10H3V3zm9.4.4v9.2L6.2 8l6.2-4.6z"/>',
  "forward-step": '<path fill="currentColor" d="M11.4 3H13v10h-1.6V3zM3.6 3.4 9.8 8 3.6 12.6V3.4z"/>',
  "shield-halved": '<path fill="currentColor" d="M8 1.5 2.4 3.6v4.1c0 3.3 2.3 5.8 5.6 6.8 3.3-1 5.6-3.5 5.6-6.8V3.6L8 1.5zM8 3.2l4 1.4v3.1c0 2.3-1.5 4.2-4 5.1V3.2z"/>',
  "file-export": '<path fill="currentColor" d="M3.5 1.5h5.2L12.5 5.3V8H11V5.4H8.2V2.7H5v10.6h4.2V15H3.5V1.5zM10 9.2h3.2l-1.2-1.2 1.1-1.1L16 9.8l-2.9 2.9-1.1-1.1 1.2-1.2H10V9.2z"/>',
  "copy": '<path fill="currentColor" d="M5.2 1.6h7.2V11H11V3.1H5.2V1.6zM3 4.2h7.2V14H3V4.2zm1.5 1.5v6.8h4.2V5.7H4.5z"/>',
  "trash": '<path fill="currentColor" d="M6 1.6h4l.5 1.2H14v1.5H2V2.8h3.5L6 1.6zM3.4 5.2h9.2L12 14.4H4L3.4 5.2z"/>',
  "up-right-from-square": '<path fill="currentColor" d="M8.6 2H14v5.4h-1.5V4.6L7.2 9.9 6.1 8.8l5.3-5.3H8.6V2zM3 4.6h4.2V6H4.5v5.5H10V9.8h1.5V13H3V4.6z"/>',
  "comment-dots": '<path fill="currentColor" d="M2.2 2.4h11.6A1.6 1.6 0 0 1 15.4 4v6.2a1.6 1.6 0 0 1-1.6 1.6H7.2L3.6 14.4v-2.6H2.2A1.6 1.6 0 0 1 .6 10.2V4A1.6 1.6 0 0 1 2.2 2.4zM5 6.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/>',
  "code-fork": '<path fill="currentColor" d="M4.2 1.8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7.6 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 10.2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM4.2 5.8h1.2c0 1.8.8 2.8 2.1 3.4V10H6.2c-1.8-.8-3-2.4-3-4.2h1zm7.6 0h-1.2c0 1.8-.8 2.8-2.1 3.4V10h1.3c1.8-.8 3-2.4 3-4.2h-1z"/>',
  "circle": '<path fill="currentColor" d="M8 1.5A6.5 6.5 0 1 0 8 14.5 6.5 6.5 0 0 0 8 1.5zm0 1.6A4.9 4.9 0 1 1 8 12.9 4.9 4.9 0 0 1 8 3.1z"/>',
  "memory": '<path fill="currentColor" d="M3 3.2h10v9.6H3V3.2zm1.5 1.5v6.6h7V4.7h-7zM1.6 5h1.2v1.4H1.6V5zm0 2.6h1.2V9H1.6V7.6zm0 2.6h1.2v1.4H1.6v-1.4zM13.2 5h1.2v1.4h-1.2V5zm0 2.6h1.2V9h-1.2V7.6zm0 2.6h1.2v1.4h-1.2v-1.4z"/>',
  "calculator": '<path fill="currentColor" d="M3.2 1.6h9.6V14.4H3.2V1.6zM4.6 3v2.6h6.8V3H4.6zm0 4.2v1.5h1.8V7.2H4.6zm2.8 0v1.5h1.8V7.2H7.4zm2.8 0v1.5h1.8V7.2h-1.8zM4.6 9.8v1.5h1.8V9.8H4.6zm2.8 0v1.5h1.8V9.8H7.4zm2.8 0v3.1h1.8V9.8h-1.8zM4.6 12.4v1.5h1.8v-1.5H4.6zm2.8 0v1.5h1.8v-1.5H7.4z"/>',
  "wave-square": '<path fill="currentColor" d="M1.6 8.8h2.2V4.2h3.4v7.6h1.6V4.2h3.4v4.6h2.2v1.5h-3.7V5.7H10.4v7.6H5.6V5.7H3.8v4.6H1.6V8.8z"/>',
  "microphone": '<path fill="currentColor" d="M8 1.6A2.4 2.4 0 0 1 10.4 4v3.4A2.4 2.4 0 0 1 8 9.8 2.4 2.4 0 0 1 5.6 7.4V4A2.4 2.4 0 0 1 8 1.6zM4.2 7.2h1.4A2.4 2.4 0 0 0 8 9.6a2.4 2.4 0 0 0 2.4-2.4h1.4A3.8 3.8 0 0 1 8.7 10.9V13H11v1.4H5V13h2.3v-2.1A3.8 3.8 0 0 1 4.2 7.2z"/>',
  "volume-high": '<path fill="currentColor" d="M2.2 6.2h2.4L8 3.4v9.2L4.6 9.8H2.2V6.2zm8.1-.8a3.4 3.4 0 0 1 0 5.2l-1-1.1a1.9 1.9 0 0 0 0-3l1-1.1zm1.8-1.8a5.6 5.6 0 0 1 0 8.8l-1-1.1a4.1 4.1 0 0 0 0-6.6l1-1.1z"/>',
  "ruler-horizontal": '<path fill="currentColor" d="M1.6 5.2h12.8v5.6H1.6V5.2zm1.5 1.5v1.6h1.2V6.7H3.1zm2.4 0v2.4h1.2V6.7H5.5zm2.4 0v1.6h1.2V6.7H7.9zm2.4 0v2.4h1.2V6.7h-1.2zm2.4 0v1.6h1.2V6.7h-1.2z"/>',
  "user": '<path fill="currentColor" d="M8 1.8A2.8 2.8 0 1 1 8 7.4 2.8 2.8 0 0 1 8 1.8zM3.2 13.4c0-2.4 2.1-4 4.8-4s4.8 1.6 4.8 4V14H3.2v-.6z"/>',
  "certificate": '<path fill="currentColor" d="M8 1.5 9.5 4l2.8.4-2 2 .5 2.8L8 8.6 5.2 9.2l.5-2.8-2-2L6.5 4 8 1.5zM5.4 10.4 4.2 14.4 8 12.8l3.8 1.6-1.2-4"/>',
  "shuffle": '<path fill="currentColor" d="M11.2 2.4 14.4 5l-3.2 2.6V6.2H9.4L7.6 8.4 9.4 10.6h1.8V9.2L14.4 11.8l-3.2 2.6v-1.4H8.6L6.4 9.6 4.2 12.2H1.6v-1.5h1.9L6.2 7.6 3.5 4.8H1.6V3.3h2.6L6.4 6.4 8.6 3.8h2.6V2.4z"/>',
  "download": '<path fill="currentColor" d="M7.2 1.8h1.6v6.3l2.1-2.1 1.1 1.1L8 11.2 4 7.1 5.1 6l2.1 2.1V1.8zM2.4 12.4h11.2V14H2.4v-1.6z"/>',
};

function svgFor(name, extraClass) {
  const inner = ICONS[name];
  if (!inner) {
    throw new Error("No SVG for icon: " + name);
  }
  const cls = extraClass ? "hub-icon " + extraClass : "hub-icon";
  return (
    '<svg class="' +
    cls +
    '" viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true" focusable="false">' +
    inner +
    "</svg>"
  );
}

function iconNameFromClass(className) {
  const parts = className.split(/\s+/).filter(Boolean);
  const fa = parts.find(function (part) {
    return /^fa-[a-z0-9-]+$/.test(part) && part !== "fa-solid" && part !== "fa-regular" && part !== "fa-brands" && part !== "fa";
  });
  if (!fa) return null;
  return fa.slice(3);
}

function extraClasses(className) {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .filter(function (part) {
      return !/^fa(-|$)/.test(part) && part !== "fas" && part !== "far" && part !== "fab";
    })
    .join(" ");
}

function replaceStaticIcons(html) {
  return html.replace(/<i\s+([^>]*?)>(?:\s*)<\/i>/gi, function (full, attrs) {
    const classMatch = attrs.match(/\bclass\s*=\s*"([^"]*)"/i);
    if (!classMatch || !/\bfa-/.test(classMatch[1])) return full;
    const name = iconNameFromClass(classMatch[1]);
    if (!name) return full;
    return svgFor(name, extraClasses(classMatch[1]));
  });
}

function replaceCss(html) {
  return html
    .replace(/\.fa-solid,\.fa-regular,\.fas,\.far,\.fa-brands\{color:var\(--teal\)\}/g, ".hub-icon{color:var(--teal)}")
    .replace(/\.band \.fa-solid,\.band \.fas,\.band \.fa-brands,\.btn-teal \.fa-solid,\.btn-teal \.fas,\.btn-teal \.fa-brands\{color:#fff\}/g, ".band .hub-icon,.btn-teal .hub-icon{color:#fff}")
    .replace(/\.band \.fa-solid,\.band \.fas,\.btn-teal \.fa-solid\{color:#fff\}/g, ".band .hub-icon,.btn-teal .hub-icon{color:#fff}")
    .replace(/\.band \.fa-solid,\.band \.fas,\.btn-teal \.fa-solid,\.btn-teal \.fas,\.navbar-dark \.fa-solid\{color:#fff\}/g, ".band .hub-icon,.btn-teal .hub-icon,.navbar-dark .hub-icon{color:#fff}")
    .replace(/\.btn-outline-light:hover \.fa-brands\{color:var\(--navy\)\}/g, ".btn-outline-light:hover .hub-icon{color:var(--navy)}")
    .replace(/\.btn-check:checked\+\.btn-outline-teal \.fa-solid\{color:#fff\}/g, ".btn-check:checked+.btn-outline-teal .hub-icon{color:#fff}")
    .replace(/\.mark i\{color:inherit!important\}/g, ".mark .hub-icon{color:inherit}")
    .replace(/\.flow i\{color:var\(--teal\);width:1\.1em;text-align:center\}/g, ".flow .hub-icon{color:var(--teal);width:1.1em;height:1.1em}");
}

function removeFaLinks(html) {
  return html.replace(/[ \t]*<link[^>]*font-awesome[^>]*>\s*/gi, "");
}

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(child, files);
    else if (entry.isFile() && child.endsWith(".html")) files.push(child);
  }
}

const files = [];
walk(root, files);
let changed = 0;
for (const file of files) {
  const before = fs.readFileSync(file, "utf8");
  let after = replaceStaticIcons(before);
  after = replaceCss(after);
  after = removeFaLinks(after);
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log("updated " + path.relative(root, file));
  }
}
console.log("Updated " + changed + " HTML file(s).");
module.exports = { ICONS, svgFor };
