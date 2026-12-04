/* مجموعة أيقونات SVG خطّية — تُستخدم في المتجر ولوحة التحكم */
const ICONS = {
  "pen": '<path d="M4 20l1.2-4.2L16.4 4.6a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.2 18.8 4 20z"/><path d="M14.5 6.5l3 3"/>',
  "highlighter": '<path d="M5 15l8.5-8.5a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L9 19l-5 1 1-5z"/><path d="M4 21h9"/>',
  "notebook": '<rect x="6" y="3" width="14" height="18" rx="2"/><path d="M6 7H4M6 11H4M6 15H4M6 19H4"/><path d="M10 8h6M10 12h6"/>',
  "ruler": '<rect x="2.5" y="9" width="19" height="6" rx="1.5" transform="rotate(-30 12 12)"/><path d="M8.5 10.5l1 1.7M11.5 8.7l1 1.7M14.5 6.9l1 1.7"/>',
  "calculator": '<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect x="8" y="6" width="8" height="3.5" rx="1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01"/>',
  "lamp": '<path d="M8 3h8l3 7H5l3-7z"/><path d="M12 10v7"/><path d="M8 21h8M10 17h4a2 2 0 0 1 2 2v2H8v-2a2 2 0 0 1 2-2z"/>',
  "desk": '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 8h4M8 11.5h8M8 15h6"/>',
  "phone-stand": '<rect x="7" y="2.5" width="10" height="15" rx="2.5"/><path d="M12 17.5V20M8.5 21.5h7"/>',
  "headphones": '<path d="M4 14a8 8 0 0 1 16 0"/><rect x="3" y="13.5" width="4" height="7" rx="2"/><rect x="17" y="13.5" width="4" height="7" rx="2"/>',
  "powerbank": '<rect x="4" y="7" width="16" height="10" rx="3"/><path d="M8 12h4M17.5 10.5v3"/>',
  "charger": '<path d="M9 2v5M15 2v5"/><path d="M7 7h10v4a5 5 0 0 1-10 0V7z"/><path d="M12 16v6"/>',
  "bottle": '<path d="M10 2h4M10.5 5h3a1 1 0 0 1 1 1v1.5a4 4 0 0 1 1.5 3.1V20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9.4A4 4 0 0 1 9.5 7.5V6a1 1 0 0 1 1-1z"/>',
  "alarm": '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2"/><path d="M5 3.5L3 6M19 3.5L21 6"/>',
  "earplugs": '<path d="M8 4a3.5 3.5 0 0 1 3.5 3.5c0 2.5-1.5 3.5-1.5 6V20a1.8 1.8 0 0 1-3.6 0v-6.5C6.4 11 5 10 5 7.5A3.5 3.5 0 0 1 8 4z"/><path d="M16 4a3.5 3.5 0 0 1 3.5 3.5c0 2.5-1.5 3.5-1.5 6v5"/>',
  "folder": '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/>',
  "bag": '<path d="M6 8h12l1 12.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20.5L6 8z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/>',
  "sticky": '<path d="M5 4h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M20 14h-6v6"/>',
  "watch": '<circle cx="12" cy="12" r="6.5"/><path d="M12 8.5V12l2 1.5"/><path d="M9.5 5.5L10 2h4l.5 3.5M9.5 18.5L10 22h4l.5-3.5"/>',
  "backpack": '<path d="M7 9a5 5 0 0 1 10 0v9a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V9z"/><path d="M7 13h10M10 17h4"/><path d="M9 4.5a3 3 0 0 1 6 0"/>',
  "scissors": '<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="17.5" r="2.5"/><path d="M8.7 8.2L20 19M8.7 15.8L20 5"/>',
  "paper": '<path d="M7 2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v5h5M9 12h6M9 16h6"/>',
  "mouse": '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3.5"/>',
  "keyboard": '<rect x="2.5" y="7" width="19" height="10" rx="2"/><path d="M6 10.5h.01M9.5 10.5h.01M13 10.5h.01M16.5 10.5h.01M18.5 13.5h.01M7 13.5h8"/>',
  "check": '<circle cx="12" cy="12" r="9.5"/><path d="M8 12.5l2.7 2.7L16.5 9"/>',
  "shield": '<path d="M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6l8-3z"/><path d="M8.8 12l2.3 2.3 4.2-4.5"/>',
  "heart": '<path d="M12 20.5S3.5 15.5 3.5 9.5A4.5 4.5 0 0 1 12 6.7a4.5 4.5 0 0 1 8.5 2.8c0 6-8.5 11-8.5 11z"/>',
  "star": '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9L6.6 19.6l1.1-6L3.2 9.4l6.1-.8L12 3z"/>',
  "cart": '<circle cx="9.5" cy="20" r="1.6"/><circle cx="17.5" cy="20" r="1.6"/><path d="M3 4h2.4l2.5 11h10.2l2.4-8H7"/>',
  "external": '<path d="M14 4h6v6"/><path d="M20 4L11 13"/><path d="M19 14v5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 19V7a1.5 1.5 0 0 1 1.5-1.5H10"/>',
  "trash": '<path d="M4 7h16M9.5 7V4.5h5V7"/><path d="M6.5 7l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13"/><path d="M10 11v6M14 11v6"/>',
  "edit": '<path d="M4 20l1.2-4.2L16.4 4.6a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.2 18.8 4 20z"/><path d="M14.5 6.5l3 3"/><path d="M13 20h8"/>',
  "plus": '<path d="M12 5v14M5 12h14"/>',
  "up": '<path d="M12 19V5M6 11l6-6 6 6"/>',
  "down": '<path d="M12 5v14M6 13l6 6 6-6"/>',
  "eye": '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  "save": '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M8 3v5h7V3"/><rect x="8" y="13" width="8" height="8" rx="1"/>',
  "key": '<circle cx="8" cy="14" r="4.5"/><path d="M11.5 10.5L20 2M16 6l3 3M13 9l2 2"/>',
  "tag": '<path d="M3 11V4a1 1 0 0 1 1-1h7l9.3 9.3a1.5 1.5 0 0 1 0 2.1l-5.9 5.9a1.5 1.5 0 0 1-2.1 0L3 11z"/><circle cx="7.5" cy="7.5" r="1.4"/>',
  "refresh": '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 3v4.5h-4.5"/>'
};

function iconSVG(name, cls) {
  const body = ICONS[name] || ICONS["tag"];
  return '<svg class="ic ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
}

/* يملأ أي عنصر عليه data-icon بأيقونته */
function hydrateIcons(root) {
  (root || document).querySelectorAll("[data-icon]").forEach(function (el) {
    el.innerHTML = iconSVG(el.getAttribute("data-icon"));
  });
}
