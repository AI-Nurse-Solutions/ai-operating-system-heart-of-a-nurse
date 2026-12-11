/* Copyright 2026 Robert Domondon. SPDX-License-Identifier: Apache-2.0 */
(() => {
  const catalogs = new Map();
  for (const section of document.querySelectorAll('[data-catalog]')) {
    const courses = [...section.querySelectorAll('.course')];
    const controls = section.querySelector('.controls');
    const search = controls.querySelector('input');
    const category = controls.querySelector('select');
    const count = section.querySelector('[role="status"]');

    for (const name of new Set(courses.map(course => course.dataset.category))) {
      category.add(new Option(name, name));
    }

    function filter() {
      const query = search.value.trim().toLowerCase();
      let visible = 0;
      for (const course of courses) {
        const inCategory = category.value === 'all' || course.dataset.category === category.value;
        course.hidden = !(inCategory && course.textContent.toLowerCase().includes(query));
        if (!course.hidden) visible++;
      }
      count.textContent = visible + ' of ' + courses.length + ' outlines';
    }

    search.addEventListener('input', filter);
    category.addEventListener('change', filter);
    controls.querySelector('[data-expand]').addEventListener('click', () => {
      for (const course of courses) {
        if (!course.hidden) course.querySelector('details').open = true;
      }
    });
    controls.querySelector('[data-collapse]').addEventListener('click', () => {
      for (const course of courses) course.querySelector('details').open = false;
    });
    controls.hidden = false;
    filter();
    catalogs.set(section, () => {
      search.value = '';
      category.value = 'all';
      filter();
    });
  }

  function revealCourse(hash) {
    const course = document.getElementById(hash.slice(1));
    if (!course?.classList.contains('course')) return;
    if (course.hidden) catalogs.get(course.closest('[data-catalog]'))();
    course.querySelector('details').open = true;
    course.focus({preventScroll: true});
    course.scrollIntoView({block: 'start'});
  }

  window.addEventListener('hashchange', () => revealCourse(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link?.hash && link.hash === location.hash) revealCourse(link.hash);
  });
  revealCourse(location.hash);
})();
