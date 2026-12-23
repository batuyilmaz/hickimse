(() => {
  let meaning = 'numbers-4';

  window.hlWords = ({ root, data, TR }) => {
    const words = TR ? {
      meaning: 'Anlam', numbers: 'Sayılar', pronouns: 'Zamirler', previous: 'Önceki',
      next: 'Sonraki', shared: 'Ortak kök', uncertain: 'Aile bağlantısı belirsiz',
      fallback: 'Bu kolun sitede sözcüğü yok. Ailenin biçimleri:',
      empty: 'Bu anlam için biçim kayıtlı değil.',
    } : {
      meaning: 'Meaning', numbers: 'Numbers', pronouns: 'Pronouns', previous: 'Previous',
      next: 'Next', shared: 'Shared root', uncertain: 'Uncertain family connection',
      fallback: 'This branch has no words on the site. Forms of the family:',
      empty: 'No forms are listed for this meaning.',
    };

    function element(tag, className, text) {
      const node = root.ownerDocument.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    function formSpan(form) {
      const span = element('span', 'hlw__form', form);
      span.lang = 'und';
      return span;
    }

    function show(family, langKeys = []) {
      const keys = new Set(langKeys);
      const panel = element('section', 'hlw');
      const controls = element('div', 'hlw__controls');
      const label = element('label', 'hlw__label', words.meaning);
      const select = element('select');
      label.append(select);
      for (const page of ['numbers', 'pronouns']) {
        const group = element('optgroup');
        group.label = words[page];
        for (const item of data.meanings.filter(item => item.page === page)) {
          const option = element('option', '', item.t);
          option.value = item.k;
          group.append(option);
        }
        select.append(group);
      }

      const previous = element('button', '', '←');
      const next = element('button', '', '→');
      previous.type = next.type = 'button';
      previous.setAttribute('aria-label', words.previous);
      next.setAttribute('aria-label', words.next);
      const result = element('div', 'hlw__result');
      result.setAttribute('aria-live', 'polite');
      controls.append(label, previous, next);
      panel.append(controls, result);
      root.replaceChildren(panel);

      function render(changed) {
        const index = data.meanings.findIndex(item => item.k === meaning);
        previous.disabled = index <= 0;
        next.disabled = index >= data.meanings.length - 1;
        const forms = data.rows[meaning]?.[family]?.forms ?? [];
        const hasBranchForms = forms.some(([key]) => keys.has(key));
        const shown = forms.filter(([key, , , , proto]) => proto || !hasBranchForms || keys.has(key));
        const byRoot = new Map();
        for (const form of shown) {
          const shared = form[6];
          if (!byRoot.has(shared)) byRoot.set(shared, []);
          byRoot.get(shared).push(form);
        }

        const content = element('div', changed ? 'hlw__changed' : '');
        if (!hasBranchForms) content.append(element('p', 'hlw__note', words.fallback));
        if (!shown.length) content.append(element('p', 'hlw__note', words.empty));
        for (const [shared, group] of byRoot) {
          const chain = element('ul', 'hlw__chain');
          const head = element('li', 'hlw__root');
          head.append(element('span', '', `${words.shared} `), formSpan(shared));
          chain.append(head);
          const ordered = [...group.filter(form => form[4]), ...group.filter(form => !form[4])];
          for (const [, name, form, reading, , uncertain] of ordered) {
            const step = element('li');
            step.append(element('span', '', `${name} `), formSpan(form));
            if (reading) step.append(element('span', '', ` (${reading})`));
            if (uncertain) step.append(element('small', 'hlw__uncertain', words.uncertain));
            chain.append(step);
          }
          content.append(chain);
        }
        result.replaceChildren(content);
      }

      function change(value) {
        if (value === meaning) return;
        meaning = value;
        select.value = value;
        render(true);
      }

      select.value = meaning;
      select.addEventListener('change', () => change(select.value));
      previous.addEventListener('click', () => change(data.meanings[select.selectedIndex - 1].k));
      next.addEventListener('click', () => change(data.meanings[select.selectedIndex + 1].k));
      render(false);
    }

    return { show, hide: () => root.replaceChildren() };
  };
})();
