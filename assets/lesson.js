  // Offline controls for the original P94–P122 SVA teaching cards.
  for (const demo of document.querySelectorAll('[data-sva-demo]')) {
    const one = key => demo.querySelector(`[data-sva-${key}]`);
    const all = key => [...demo.querySelectorAll(`[data-sva-${key}]`)];
    const bits = all('bit');
    const initial = bits.map(b => b.textContent.trim());
    const kind = demo.dataset.svaDemo;
    const put = (key, value) => { one(key).textContent = String(value); };
    const truth = v => v ? 'True (1)' : 'False (0)';
    const values = bank => bits.filter(b => !bank || b.dataset.svaBank === bank).map(b => b.textContent.trim());
    const svgElement = (tag, attributes, text) => {
      const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key,value] of Object.entries(attributes)) element.setAttribute(key,String(value));
      if (text !== undefined) element.textContent = text;
      return element;
    };
    function update() {
      bits.forEach(b => {
        b.dataset.value = b.textContent.trim();
        b.setAttribute('aria-pressed', String(b.textContent.trim() === '1'));
      });
      if (kind === 'implication') {
        const non = demo.querySelector('input[type=radio]:checked').value === 'non';
        const delay = Number(one('range').value), total = delay + Number(non);
        put('delay', '##' + delay);
        put('expression', `a ${non ? '|=>' : '|->'} ##${delay} b`);
        put('note', `總延遲 = Implication 延遲（${Number(non)}）＋ Cycle Delay（${delay}）= ${total} 個週期。`);
        const diagram = one('implication-diagram');
        [...diagram.querySelectorAll('rect[y="82"]')].forEach((r,i) => {
          r.setAttribute('fill',i === total ? '#16a34a' : 'currentColor');
          r.setAttribute('fill-opacity',i === total ? '1' : '0.05');
        });
        [...diagram.querySelectorAll('text[y="103"]')].slice(0,6).forEach((t,i) => {
          t.textContent = i === total ? '1' : '–';t.setAttribute('fill',i === total ? 'white' : 'currentColor');
        });
        diagram.querySelector('text[y="140"]').textContent = `b 必須在 Cycle ${total} 成立`;
      } else if (kind === 'repetition') {
        const mode = demo.querySelector('input[type=radio]:checked').value;
        const v = values(), ones = v.map((x,i) => x === '1' ? i : -1).filter(i => i >= 0);
        let ends = [];
        if (mode === 'con' && v.slice(0,3).every(x => x === '1')) ends = [2];
        if (mode === 'goto' && ones.length >= 3) ends = [ones[2]];
        if (mode === 'non' && ones.length >= 3) ends = Array.from({length:(ones[3] ?? 8)-ones[2]},(_,i) => ones[2]+i);
        put('count', `${ones.length} 次`);put('match',ends.length ? '匹配成功' : '目前沒有完整匹配');
        put('ends', ends.length ? ends.map(i => `C${i}`).join('、') : '—');
        put('note', mode === 'con' ? '必須從 C0 開始連續三個週期為 1。' : mode === 'goto' ? '終點固定在第三次 b 成立的位置。' : '第三次 b 成立後，只要沒有第四次 b 成立，就可以繼續延伸匹配終點。');
        bits.forEach((b,i) => b.dataset.endpoint = String(ends.includes(i)));
      } else if (kind === 'functions') {
        const v = values(), count = v.filter(x => x === '1').length;
        put('onehot',truth(count === 1));put('onehot0',truth(count <= 1));
        put('unknown',truth(v.some(x => x === 'X' || x === 'Z')));put('count',count);
      } else if (kind === 'sampled') {
        const previous = values('previous'), current = values('current');
        const a = previous[3], b = current[3], same = previous.join('') === current.join('');
        put('rose',truth(b === '1' && a !== '1'));put('fell',truth(b === '0' && a !== '0'));
        put('stable',truth(same));put('changed',truth(!same));
      } else if (kind === 'past') {
        const ticks = Number(one('range').value), index = 5-ticks, v = [12,25,30,42,56,80];
        put('expression',`$past(data, ${ticks})`);put('past-result',v[index]);
        const diagram = one('past-diagram');
        [...diagram.querySelectorAll('rect')].forEach((r,i) => {
          r.setAttribute('fill',i === index ? '#16a34a' : i === 5 ? '#24549a' : 'currentColor');
          r.setAttribute('fill-opacity',i === index || i === 5 ? '1' : '0.07');
        });
        [...diagram.querySelectorAll('text[y="63"]')].forEach((t,i) => t.setAttribute('fill',i === index || i === 5 ? 'white' : 'currentColor'));
        const x = 37+53*index;
        diagram.querySelector('path').setAttribute('d',`M302 82 V103 H${x} V82 m-5 6 5 -6 5 6`);
        diagram.querySelector('text[y="119"]').textContent = `往回 ${ticks} 個週期`;
      } else if (kind === 'binding') {
        const instance = demo.querySelector('input[type=radio]:checked').value === 'instance', image = one('binding-image');
        image.src = instance ? image.dataset.svaInstanceSrc : image.dataset.svaModuleSrc;
        put('expression',instance ? 'bind TOP.CPU2 cpu_props cpu_rules1(a,b,c);' : 'bind cpu cpu_props cpu_rules1(a,b,c);');
        put('count',instance ? 1 : 2);
      } else if (kind === 'fifo') {
        const reset = values('reset'), full = values('full'), empty = values('empty');
        const failures = reset.map((v,i) => v === '1' && full[i] === '1' && empty[i] === '1');
        put('failures',failures.filter(Boolean).length);
        put('log',failures.some(Boolean) ? failures.flatMap((v,i) => v ? [`C${i}: Assertion Fail — full && empty`] : []).join('\n') : 'No assertion failures');
        const diagram = one('fifo-diagram'), paths = [...diagram.querySelectorAll('path')];
        [reset,full,empty].forEach((v,j) => {
          const y = value => 99+45*j-(value === '1' ? 24 : 0);
          paths[j+1].setAttribute('d',`M60 ${y(v[0])} `+v.map((x,i) => `H${60+47*i} V${y(x)} H${106+47*i}`).join(' '));
        });
        // Keep the original waveform; replace only its per-cycle result marks.
        for (const p of paths.slice(4)) p.remove();
        for (const t of [...diagram.querySelectorAll('text[y="218"]')]) if (t.getAttribute('x') !== '3') t.remove();
        diagram.querySelector('[data-sva-markers]')?.remove();
        const markers = svgElement('g',{'data-sva-markers':''});
        reset.forEach((v,i) => {
          const x = 83+47*i;
          markers.append(v === '0' ? svgElement('text',{x,y:218,'text-anchor':'middle',fill:'#64748b','font-size':15},'–') : svgElement('path',{d:`M${x} 196 v22 m-5 -7 5 7 5 -7`,stroke:failures[i] ? '#dc2626' : '#16a34a','stroke-width':2.2,fill:'none'}));
        });
        diagram.append(markers);
      } else if (kind === 'mutex') {
        const v = values(), count = v.filter(x => x === '1').length;
        put('vector',v.join(''));put('onehot0',count <= 1 ? 'Pass' : 'Fail');put('onehot',count === 1 ? 'Pass' : 'Fail');
      }
    }
    bits.forEach(b => b.addEventListener('click',() => {
      const states = kind === 'functions' ? ['0','1','X','Z'] : ['0','1'];
      b.textContent = states[(states.indexOf(b.textContent.trim())+1)%states.length];update();
    }));
    one('reset')?.addEventListener('click',() => {bits.forEach((b,i) => b.textContent = initial[i]);update();});
    demo.addEventListener('change',update);demo.addEventListener('input',update);
    window.addEventListener('pageshow',update);update();
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const field = document.createElement("textarea");
      const focused = document.activeElement;
      field.value = text;
      field.readOnly = true;
      field.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.append(field);
      field.select();
      try {
        if (!document.execCommand("copy")) throw new Error("Copy failed");
      } finally {
        field.remove();
        focused?.focus({ preventScroll: true });
      }
    }
  }

  for (const block of document.querySelectorAll(".code-block")) {
    const pre = block.querySelector("pre");
    const copy = block.querySelector("[data-copy]");
    const wrap = block.querySelector("[data-wrap]");
    let feedbackTimer;
    block.querySelector(".code-actions").hidden = false;
    wrap.addEventListener("click", () => {
      const enabled = pre.classList.toggle("wrap");
      wrap.setAttribute("aria-pressed", String(enabled));
    });
    copy.addEventListener("click", async () => {
      window.clearTimeout(feedbackTimer);
      try {
        await copyText(pre.textContent);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Copy failed";
      }
      feedbackTimer = window.setTimeout(() => { copy.textContent = "Copy code"; }, 2400);
    });
  }

  for (const quiz of document.querySelectorAll(".quiz-card")) {
    const options = quiz.querySelector("fieldset");
    const status = quiz.querySelector(".quiz-status");
    const explanation = quiz.querySelector(".quiz-explanation");
    const reveal = quiz.querySelector("[aria-controls]");
    const reset = quiz.querySelector(".quiz-actions button:first-child");

    function showExplanation(visible) {
      explanation.hidden = !visible;
      reveal.setAttribute("aria-expanded", String(visible));
      reveal.textContent = visible ? "Hide explanation" : "Show explanation";
      reset.disabled = !visible && !options.querySelector(":checked");
    }

    function showResult(answer) {
      const correct = answer === quiz.dataset.answer;
      status.textContent = correct ? status.dataset.correct : "答錯了，可重新作答。";
      status.dataset.result = correct ? "correct" : "wrong";
      showExplanation(correct);
    }

    options.disabled = false;
    reveal.hidden = false;
    reset.hidden = false;
    showExplanation(false);

    function selectedAnswer() {
      return quiz.dataset.multiple !== undefined
        ? [...options.querySelectorAll("input:checked")].map(input => input.value).join(",")
        : options.querySelector(":checked")?.value;
    }
    options.addEventListener("change", () => showResult(selectedAnswer()));
    window.addEventListener("pageshow", () => {
      window.setTimeout(() => {
        const restored = options.querySelector(":checked");
        if (restored && !status.textContent) showResult(selectedAnswer());
      }, 0);
    });
    reveal.addEventListener("click", () => showExplanation(explanation.hidden));
    reset.addEventListener("click", () => {
      for (const option of options.querySelectorAll("input")) option.checked = false;
      status.textContent = "";
      delete status.dataset.result;
      showExplanation(false);
      options.querySelector("input").focus();
    });
  }

  for (const group of document.querySelectorAll("[data-quiz-group]")) {
    const questions = [...group.querySelectorAll(".quiz-card")];
    const score = group.querySelector("[data-quiz-score]");
    const resetGroup = group.querySelector("[data-quiz-reset-group]");
    const resetButtons = questions.map((question) => question.querySelector(".quiz-actions button:first-child"));

    function updateScore() {
      const correct = questions.filter((question) =>
        question.querySelector(".quiz-status").dataset.result === "correct"
      ).length;
      const result = `${correct}/${questions.length}`;
      score.textContent = group.dataset.scoreFormat === "ratio" ? result : `${result} 答對`;
    }

    resetGroup.hidden = false;
    group.addEventListener("change", updateScore);
    group.addEventListener("click", updateScore);
    window.addEventListener("pageshow", () => window.setTimeout(updateScore, 0));
    resetGroup.addEventListener("click", () => {
      resetButtons.forEach((button) => button.click());
      questions[0].querySelector("input").focus();
      updateScore();
    });
  }

  function codeToken(style, text) {
    const span = document.createElement("span");
    span.className = `hljs-${style}`;
    span.textContent = text;
    return span;
  }

  function literalCell(value, index) {
    const cell = document.createElement("span");
    cell.className = "literal-cell";
    cell.dataset.value = value;
    cell.textContent = value;
    if (index !== undefined) {
      const label = document.createElement("small");
      label.textContent = `[${index}]`;
      cell.append(label);
    }
    return cell;
  }

  for (const demo of document.querySelectorAll("[data-vector-demo]")) {
    const code = demo.querySelector("pre code");
    const cells = demo.querySelector("[data-demo-cells]");
    const caption = demo.querySelector("[data-demo-caption]");

    function updateVector() {
      const width = Number(demo.querySelector('[name="fill-width"]:checked').value);
      const value = demo.querySelector('[name="fill-literal"]:checked').value;
      code.replaceChildren(
        codeToken("type", "logic"), " [", codeToken("number", String(width - 1)), ":",
        codeToken("number", "0"), "] ", codeToken("variable", "data"), ";\n",
        codeToken("variable", "data"), " = ", codeToken("number", `'${value}`), ";"
      );
      cells.replaceChildren(...Array.from({ length: width }, () => literalCell(value)));
      caption.textContent = `共 ${width} 個 bit，自動填滿 ${value}。`;
    }

    demo.addEventListener("change", updateVector);
    window.addEventListener("pageshow", updateVector);
    updateVector();
  }

  for (const demo of document.querySelectorAll("[data-array-demo]")) {
    const countSlider = demo.querySelector("[data-repeat-count]");
    const valueSlider = demo.querySelector("[data-repeat-value]");
    const countLabel = demo.querySelector('output[for="repeat-count"]');
    const valueLabel = demo.querySelector('output[for="repeat-value"]');
    const code = demo.querySelector("pre code");
    const cells = demo.querySelector("[data-demo-cells]");

    function updateArray() {
      const count = countSlider.value;
      const value = valueSlider.value;
      countLabel.value = count;
      valueLabel.value = value;
      code.replaceChildren(
        codeToken("type", "int"), " ", codeToken("variable", "mem"), "[", codeToken("number", count),
        "] = '{", codeToken("number", count), "{", codeToken("number", value), "}};"
      );
      cells.replaceChildren(...Array.from({ length: Number(count) }, (_, index) => literalCell(value, index)));
    }

    demo.addEventListener("input", updateArray);
    window.addEventListener("pageshow", updateArray);
    updateArray();
  }

  function bindDemoChoices(demo, update) {
    demo.addEventListener("change", update);
    window.addEventListener("pageshow", update);
    update();
  }

  for (const demo of document.querySelectorAll("[data-size-casting]")) {
    const expression = demo.querySelector("[data-cast-code]");
    const cells = demo.querySelector("[data-demo-cells]");
    const caption = demo.querySelector("[data-cast-note]");
    const sourceBits = "10110101";

    bindDemoChoices(demo, () => {
      const width = Number(demo.querySelector('[name="cast-size"]:checked').value);
      const result = sourceBits.slice(-width).padStart(width, "0");
      expression.textContent = `${width}'(8'b${sourceBits})`;
      cells.replaceChildren(...Array.from(result, (bit) => literalCell(bit)));
      caption.textContent = width < 8 ? `截去高位，保留低 ${width} bits。`
        : width === 8 ? "位元寬度與內容維持不變。" : "Unsigned 資料的高位補 0。";
    });
  }

  for (const demo of document.querySelectorAll("[data-dynamic-casting]")) {
    const states = [...demo.querySelectorAll("circle[data-state]")];
    const input = demo.querySelector("[data-cast-input]");
    const status = demo.querySelector("[data-cast-status]");
    const result = demo.querySelector("[data-cast-result]");
    const caption = demo.querySelector("[data-dynamic-note]");
    const failureExplanation = caption.textContent;

    bindDemoChoices(demo, () => {
      const current = Number(demo.querySelector('[name="cast-state"]:checked').value);
      const candidate = current + 1;
      const success = candidate < states.length;
      const finalState = success ? `S${candidate + 1}` : "S1";
      states.forEach((circle, index) => circle.classList.toggle("selected-state", index === current));
      input.textContent = String(candidate);
      status.textContent = success ? "1（成功）" : "0（失敗）";
      result.textContent = finalState;
      caption.textContent = success
        ? `數值 ${candidate} 屬於 enum 定義的合法狀態，因此轉換成功，next_state 更新為 ${finalState}。`
        : failureExplanation;
    });
  }

  for (const demo of document.querySelectorAll("[data-memory-operations]")) {
    const cells = demo.querySelector("[data-demo-cells]");
    const result = demo.querySelector("[data-memory-result]");
    const code = demo.querySelector("[data-memory-code]");
    const original = 0xabcd;
    const operations = {
      original: [original, "memory[i] = 16'hABCD;"],
      invert: [(~original) & 0xffff, "memory[i] = ~memory[i];"],
      "clear-high": [original & 0xff, "memory[i][15:8] = 0;"],
    };

    bindDemoChoices(demo, () => {
      const selection = demo.querySelector('[name="memory-operation"]:checked').value;
      const [value, statement] = operations[selection];
      const bits = value.toString(2).padStart(16, "0");
      const hex = value.toString(16).toUpperCase().padStart(4, "0");
      cells.replaceChildren(...Array.from(bits, (bit) => literalCell(bit)));
      result.textContent = `16'h${hex}`;
      code.textContent = statement;
    });
  }

  for (const demo of document.querySelectorAll("[data-enum-methods]")) {
    const names = ["IDLE", "TEST", "START", "DONE"];
    const values = [0, 3, 7, 9];
    const distanceInput = demo.querySelector("[data-enum-distance]");
    const distanceLabel = demo.querySelector("[data-enum-distance-label]");
    const expression = demo.querySelector("[data-enum-expression]");
    const result = demo.querySelector("[data-enum-result]");
    const note = demo.querySelector("[data-enum-note]");
    const stateBoxes = [...demo.querySelectorAll("rect[data-enum-state]")];

    function updateEnumMethod() {
      const current = Number(demo.querySelector('[name="enum-current-state"]:checked').value);
      const method = demo.querySelector('[name="enum-method"]:checked').value;
      const distance = Number(distanceInput.value);
      const next = (current + distance) % names.length;
      const previous = ((current - distance) % names.length + names.length) % names.length;
      const indices = { first: 0, last: names.length - 1, next, prev: previous };
      const index = indices[method];
      const labels = { num: String(names.length), name: JSON.stringify(names[current]) };
      const argument = ["next", "prev"].includes(method) ? String(distance) : "";

      distanceLabel.value = String(distance);
      expression.textContent = `state.${method}(${argument})`;
      result.textContent = labels[method] ?? `${names[index]} (${values[index]})`;
      note.textContent = `目前 state 仍然是 ${names[current]}，呼叫方法本身不會修改 state。`;
      stateBoxes.forEach((box, stateIndex) => {
        box.setAttribute("fill", stateIndex === current ? "#2563eb18" : "none");
        box.setAttribute("stroke", stateIndex === index ? "#16a34a" : "#888888");
        box.setAttribute("stroke-width", stateIndex === index ? "2" : "1");
      });
    }

    demo.addEventListener("input", updateEnumMethod);
    bindDemoChoices(demo, updateEnumMethod);
  }

  function readHex(field, digits) {
    const text = field.value.trim();
    const valid = new RegExp(`^[0-9a-fA-F]{1,${digits}}$`).test(text);
    field.setCustomValidity(valid ? "" : `請輸入 1～${digits} 位 HEX（0–9、A–F）。`);
    field.setAttribute("aria-invalid", String(!valid));
    return valid ? text.toUpperCase().padStart(digits, "0") : null;
  }

  for (const demo of document.querySelectorAll("[data-loop-demo]")) {
    const startInput = demo.querySelector("[data-loop-start]");
    function updateLoop() {
      const start = Number(startInput.value);
      const isDoWhile = demo.querySelector('[name="loop-mode"]:checked').value === "do";
      const count = Math.max(isDoWhile ? 1 : 0, 5 - start);
      const sequence = [];
      for (let i = 0; i <= count; i++) {
        if (i > 0) sequence.push(" → ");
        sequence.push(literalCell(String(start + i)));
      }
      demo.querySelector("[data-loop-start-label]").textContent = String(start);
      demo.querySelector("[data-loop-sequence]").replaceChildren(...sequence);
      demo.querySelector("[data-loop-count]").textContent = `${count} 次`;
      demo.querySelector("[data-loop-final]").textContent = String(start + count);
    }
    demo.addEventListener("input", updateLoop);
    bindDemoChoices(demo, updateLoop);
  }

  for (const demo of document.querySelectorAll("[data-foreach-demo]")) {
    const slider = demo.querySelector("[data-foreach-step]");
    const previous = demo.querySelector("[data-foreach-prev]");
    const next = demo.querySelector("[data-foreach-next]");
    const play = demo.querySelector("[data-foreach-play]");
    const cells = [...demo.querySelectorAll("[data-foreach-cell]")];
    const values = [...demo.querySelectorAll("[data-foreach-value]")];
    let timer, playing = false;
    function stopForeach() {
      window.clearTimeout(timer);
      playing = false;
      play.textContent = "播放";
      play.setAttribute("aria-pressed", "false");
      play.setAttribute("aria-label", "播放 Array 遍歷");
    }
    function renderForeach() {
      const step = Number(slider.value);
      demo.querySelector("[data-foreach-progress]").textContent = `${step} / 24`;
      const k = Math.floor((step - 1) / 3) + 1, m = (step - 1) % 3 + 1;
      demo.querySelector("[data-foreach-note]").textContent = step === 0 ? "尚未開始初始化" : `prod[${k}][${m}] = ${k} × ${m} = ${k * m}`;
      cells.forEach((cell, index) => {
        cell.setAttribute("fill", index === step - 1 ? "#2563eb30" : index < step ? "#0d948818" : "#64748b0c");
        cell.setAttribute("stroke", index === step - 1 ? "#2563eb" : "#94a3b8");
        cell.setAttribute("stroke-opacity", index === step - 1 ? "1" : "0.4");
      });
      values.forEach((value, index) => {
        value.textContent = index < step ? String((Math.floor(index / 3) + 1) * (index % 3 + 1)) : "—";
        value.setAttribute("fill", index < step ? "#0d9488" : "#94a3b8");
      });
      previous.disabled = step === 0;
      next.disabled = step === 24;
      if (step === 24) stopForeach();
    }
    function moveForeach(offset) {
      stopForeach();
      slider.value = String(Math.max(0, Math.min(24, Number(slider.value) + offset)));
      renderForeach();
    }
    previous.addEventListener("click", () => moveForeach(-1));
    next.addEventListener("click", () => moveForeach(1));
    slider.addEventListener("input", () => { stopForeach(); renderForeach(); });
    play.addEventListener("click", () => {
      if (playing) { stopForeach(); return; }
      if (Number(slider.value) === 24) slider.value = "0";
      playing = true;
      play.textContent = "暫停";
      play.setAttribute("aria-pressed", "true");
      play.setAttribute("aria-label", "暫停 Array 遍歷");
      renderForeach();
      const tick = () => {
        if (!playing) return;
        slider.value = String(Number(slider.value) + 1);
        renderForeach();
        if (playing) timer = window.setTimeout(tick, 650);
      };
      timer = window.setTimeout(tick, 650);
    });
    window.addEventListener("pagehide", stopForeach);
    window.addEventListener("pageshow", renderForeach);
    renderForeach();
  }

  for (const demo of document.querySelectorAll("[data-packed-struct]")) {
    const tagInput = demo.querySelector("[data-struct-tag]");
    const dataInput = demo.querySelector("[data-struct-data]");
    function updatePackedStruct() {
      const tag = readHex(tagInput, 2);
      const data = readHex(dataInput, 8);
      if (tag === null || data === null) return;
      const valid = demo.querySelector('[name="struct-valid"]:checked').value;
      demo.querySelector("[data-struct-valid-result]").textContent = valid;
      demo.querySelector("[data-struct-tag-result]").textContent = tag;
      demo.querySelector("[data-struct-data-result]").textContent = data;
      demo.querySelector("[data-struct-word]").textContent = `41'h${valid}${tag}${data}`;
      demo.querySelector("[data-struct-code]").textContent =
        `data_word.valid = 1'b${valid};\ndata_word.tag = 8'h${tag};\ndata_word.data = 32'h${data};`;
    }
    demo.addEventListener("input", updatePackedStruct);
    bindDemoChoices(demo, updatePackedStruct);
  }

  for (const demo of document.querySelectorAll("[data-assignment-demo]")) {
    let a = 0, b = 1, clocks = 0;
    const mode = () => demo.querySelector('[name="assignment-mode"]:checked').value;
    const next = demo.querySelector("[data-assignment-next]");
    function renderAssignment() {
      demo.querySelector("[data-assignment-a]").textContent = String(a);
      demo.querySelector("[data-assignment-b]").textContent = String(b);
      demo.querySelector("[data-assignment-count]").textContent = String(clocks);
      demo.querySelector("[data-assignment-note]").textContent = clocks === 0 ? "Clock 上升緣之前"
        : mode() === "blocking" ? "第一次 Clock 上升緣後，a 與 b 都變成 1。" : "因為兩行都使用更新前的資料。";
      next.disabled = clocks >= 5;
    }
    function resetAssignment() { a = 0; b = 1; clocks = 0; renderAssignment(); }
    next.addEventListener("click", () => {
      if (clocks >= 5) return;
      if (mode() === "blocking") { a = b; b = a; }
      else { [a, b] = [b, a]; }
      clocks += 1;
      renderAssignment();
    });
    demo.querySelector("[data-assignment-reset]").addEventListener("click", resetAssignment);
    demo.addEventListener("change", resetAssignment);
    resetAssignment();
  }

  for (const demo of document.querySelectorAll("[data-struct-union]")) {
    let a = "AA", b = "BB", shared = "BB";
    function updateWrites() {
      demo.querySelector("[data-write-sa]").textContent = a;
      demo.querySelector("[data-write-sb]").textContent = b;
      demo.querySelector("[data-write-u]").textContent = shared;
      demo.querySelector("[data-write-note]").textContent = `a = ${shared}，b = ${shared}`;
    }
    demo.querySelector("[data-write-a]").addEventListener("click", () => { a = shared = "AA"; updateWrites(); });
    demo.querySelector("[data-write-b]").addEventListener("click", () => { b = shared = "BB"; updateWrites(); });
    demo.querySelector("[data-write-reset]").addEventListener("click", () => { a = b = shared = "00"; updateWrites(); });
    updateWrites();
  }

  for (const demo of document.querySelectorAll("[data-packed-union]")) {
    const inputs = [...demo.querySelectorAll("[data-union-byte]")];
    const original = inputs.map((field) => field.value);
    function updatePackedUnion() {
      const bytes = inputs.map((field) => readHex(field, 2));
      if (bytes.includes(null)) return;
      const word = bytes.join("");
      demo.querySelector("[data-union-sa]").textContent = bytes[0];
      demo.querySelector("[data-union-da]").textContent = bytes[1];
      demo.querySelector("[data-union-data]").textContent = bytes[2] + bytes[3];
      demo.querySelector("[data-union-word]").textContent = `32'h${word}`;
      demo.querySelector("[data-union-binary]").textContent = bytes.map((byte) => parseInt(byte, 16).toString(2).padStart(8, "0")).join(" ");
      for (const output of demo.querySelectorAll("[data-union-result]")) {
        output.textContent = bytes[3 - Number(output.dataset.unionResult)];
      }
    }
    demo.querySelector("[data-union-reset]").addEventListener("click", () => {
      inputs.forEach((field, index) => { field.value = original[index]; });
      updatePackedUnion();
    });
    demo.addEventListener("input", updatePackedUnion);
    bindDemoChoices(demo, updatePackedUnion);
  }

  for (const demo of document.querySelectorAll("[data-irq-demo]")) {
    const inputs = [...demo.querySelectorAll("[data-irq-input]")];
    function renderIRQ() {
      const bits = inputs.map(input => input.checked);
      const selected = bits.indexOf(true);
      const value = (selected < 0 ? 0 : 1 << selected).toString(2).padStart(4, "0");
      const warning = demo.querySelector('[name="irq-mode"]:checked').value === "unique" && bits.filter(Boolean).length > 1;
      inputs.forEach((input, i) => {
        demo.querySelector(`[data-irq-bit="${i}"]`).textContent = bits[i] ? "1" : "0";
        demo.querySelector(`[data-irq-note="${i}"]`).textContent = !bits[i] ? "未觸發" : selected === i ? "被選中" : "未被選中";
        demo.querySelector(`[data-irq-svg-bit="${i}"]`).textContent = `irq${i} = ${Number(bits[i])}`;
        const rect = demo.querySelectorAll("[data-irq-diagram] rect")[i];
        rect.setAttribute("fill", bits[i] ? "#0d948815" : "none");
        rect.setAttribute("stroke", bits[i] ? "#0d9488" : "#94a3b8");
        const path = demo.querySelectorAll("[data-irq-diagram] path")[i];
        path.setAttribute("stroke", selected === i ? "#16a34a" : "#94a3b8");
        path.setAttribute("stroke-width", selected === i ? "3" : "1.4");
      });
      demo.querySelector("[data-irq-output]").textContent = value;
      demo.querySelector("[data-irq-svg-output]").textContent = value;
      demo.querySelector("[data-irq-status]").textContent = warning ? "Warning" : "正常";
      demo.querySelector("[data-irq-result]").textContent = warning ? "多個條件同時成立，違反 unique 的互斥要求。"
        : selected < 0 ? "default：irq = 4'b0000。" : `irq${selected} 最先符合條件，因此被選中。`;
    }
    bindDemoChoices(demo, renderIRQ);
  }

  for (const demo of document.querySelectorAll("[data-fsm-demo]")) {
    const states = ["WAITE", "LOAD", "STORE"];
    let clocks = 0;
    function renderFSM() {
      const state = clocks % 3, next = (state + 1) % 3;
      demo.querySelector("[data-fsm-state]").textContent = states[state];
      demo.querySelector("[data-fsm-next]").textContent = states[next];
      demo.querySelector("[data-fsm-count]").textContent = `已經過 ${clocks} 次 Clock 上升緣`;
      demo.querySelectorAll("[data-fsm-circle]").forEach((circle, i) => {
        circle.setAttribute("fill", i === state ? "#0d9488" : i === next ? "#3b82f615" : "#64748b0c");
        circle.setAttribute("stroke", i === state ? "#0d9488" : i === next ? "#3b82f6" : "#94a3b8");
      });
      demo.querySelectorAll("[data-fsm-text]").forEach((text, i) => text.setAttribute("fill", i === state ? "#ffffff" : "currentColor"));
    }
    demo.querySelector("[data-fsm-clock]").addEventListener("click", () => { clocks++; renderFSM(); });
    demo.querySelector("[data-fsm-reset]").addEventListener("click", () => { clocks = 0; renderFSM(); });
    renderFSM();
  }

  for (const demo of document.querySelectorAll("[data-blocks-demo]")) {
    let latch = 0, ff = 0, clocks = 0;
    const d = () => Number(demo.querySelector('[name="blocks-d"]:checked').value);
    const enabled = () => demo.querySelector('[name="blocks-enable"]:checked').value === "1";
    function renderBlocks() {
      if (enabled()) latch = d();
      demo.querySelector("[data-blocks-comb]").textContent = String(enabled() ? d() : 0);
      demo.querySelector("[data-blocks-latch]").textContent = String(latch);
      demo.querySelector("[data-blocks-ff]").textContent = String(ff);
      demo.querySelector("[data-blocks-clock]").textContent = `Clock 上升緣（${clocks}）`;
    }
    demo.querySelector("[data-blocks-clock]").addEventListener("click", () => { if (enabled()) ff = d(); clocks++; renderBlocks(); });
    demo.querySelector("[data-blocks-reset]").addEventListener("click", () => {
      demo.querySelectorAll('input[type="radio"]').forEach(input => { input.checked = input.value === "0"; });
      latch = ff = clocks = 0; renderBlocks();
    });
    bindDemoChoices(demo, renderBlocks);
  }

  for (const demo of document.querySelectorAll("[data-ref-demo]")) {
    let step = 0, playing = false, timer;
    const phases = ["呼叫前", "T = 0", "T = 5", "T = 10，結束前", "Task 結束"];
    const prev = demo.querySelector("[data-ref-prev]"), next = demo.querySelector("[data-ref-next]"), play = demo.querySelector("[data-ref-play]");
    function stopRef() {
      playing = false; window.clearTimeout(timer); play.textContent = "播放"; play.setAttribute("aria-pressed", "false");
    }
    function renderRef() {
      const reference = demo.querySelector('[name="ref-mode"]:checked').value === "ref";
      const inside = step === 0 || step === 4 ? "—" : step < 3 ? "15" : "35";
      const outside = step === 4 ? "35" : !reference || step === 0 ? "5" : step < 3 ? "15" : "35";
      demo.querySelector("[data-ref-phase]").textContent = phases[step];
      demo.querySelector("[data-ref-a]").textContent = outside;
      demo.querySelector("[data-ref-x]").textContent = inside;
      demo.querySelector("[data-ref-note]").textContent = reference ? "x 與 a 是同一個變數的不同名稱。" : "Task 執行期間修改的是副本，直到結束才會更新外部變數。";
      prev.disabled = step === 0; next.disabled = step === 4;
      if (step === 4) stopRef();
    }
    prev.addEventListener("click", () => { stopRef(); step = Math.max(0, step - 1); renderRef(); });
    next.addEventListener("click", () => { stopRef(); step = Math.min(4, step + 1); renderRef(); });
    play.addEventListener("click", () => {
      if (playing) { stopRef(); return; }
      if (step === 4) step = 0;
      playing = true; play.textContent = "暫停"; play.setAttribute("aria-pressed", "true"); renderRef();
      const tick = () => { if (!playing) return; step++; renderRef(); if (playing) timer = window.setTimeout(tick, 850); };
      timer = window.setTimeout(tick, 850);
    });
    demo.addEventListener("change", () => { stopRef(); step = 0; renderRef(); });
    window.addEventListener("pagehide", stopRef);
    stopRef(); renderRef();
  }

  for (const demo of document.querySelectorAll("[data-default-demo]")) {
    const count = demo.querySelector("[data-default-count]"), step = demo.querySelector("[data-default-step]");
    function renderDefaults() {
      count.disabled = demo.querySelector("[data-default-use-count]").checked;
      step.disabled = demo.querySelector("[data-default-use-step]").checked;
      const valid = input => {
        const ok = input.disabled || input.value.trim() !== "" && Number.isInteger(Number(input.value));
        input.setCustomValidity(ok ? "" : "請輸入整數。"); input.setAttribute("aria-invalid", String(!ok)); return ok;
      };
      const validCount = valid(count), validStep = valid(step);
      if (!validCount || !validStep) { demo.querySelector("[data-default-result]").textContent = "—"; demo.querySelector("[data-default-sum]").textContent = "請輸入整數。"; return; }
      const a = count.disabled ? 0 : Number(count.value), b = step.disabled ? 1 : Number(step.value);
      const args = [];
      if (!count.disabled) args.push(`.count(${a})`);
      if (!step.disabled) args.push(`.step(${b})`);
      demo.querySelector("[data-default-call]").textContent = `incrementer(${args.join(", ")})`;
      demo.querySelector("[data-default-result]").textContent = String(a + b);
      demo.querySelector("[data-default-sum]").textContent = `${a} + ${b}`;
    }
    demo.addEventListener("input", renderDefaults);
    bindDemoChoices(demo, renderDefaults);
  }
