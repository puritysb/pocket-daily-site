(() => {
    const root = document.querySelector('.pd-demo');
    if (!root) return;
    const models = JSON.parse(root.dataset.models);
    const base = new URL('assets/', document.currentScript.src);
    const t = (ko, en) => document.documentElement.lang === 'ko' ? ko : en;
    const stage = root.querySelector('.pd-stage');
    const expand = root.querySelector('.pd-expand');
    const full = !!root.querySelector('h1');
    const layouts = {
        focus: [0, 'Reading Focus'], 'book-clock': [4, 'Book + Clock'],
        'book-agenda': [5, 'Book + Agenda'], 'book-weather': [10, 'Book + Weather'],
        list: [6, 'Reading List'], calendar: [7, 'Calendar']
    };
    const books = [
        ['Quiet Orbits', [
            t('언덕 위 천문대에는 작은 창이 하나 있었다. 해가 지면 나는 그 창으로 마을의 불빛이 하나씩 켜지는 모습을 지켜보았다.', 'The observatory on the hill had one small window. At dusk I watched the lights of the village come on, one by one.'),
            t('어느 저녁, 강 건너에 낯선 빛이 보였다. 지도에는 오래된 사과나무 한 그루만 그려진 곳이었다.', 'One evening a new light appeared across the river. My map showed only an old apple tree there.'),
            t('다음 날 나는 다리를 건넜다. 나뭇가지에 매달린 유리병이 아침 햇살을 모으고 있었다.', 'The next day I crossed the bridge. A glass jar hanging from a branch was catching the morning sun.')
        ]],
        ['Field Notes', [
            t('첫차에서 내리니 바다가 보였다. 수첩의 첫 장에 수평선을 한 줄 그었다.', 'From the first bus of the morning I stepped out into a view of the sea. I drew the horizon across a fresh page.'),
            t('물이 빠진 자리에 작은 웅덩이가 남았다. 바람이 잦아들자 그 안에 구름이 떠올랐다.', 'The tide left a small pool behind. When the wind dropped, clouds appeared in it.'),
            t('집에 돌아와 수첩을 펼쳤다. 종이 사이에 모래 몇 알이 반짝였다.', 'At home I opened my notebook. A few grains of sand glittered between the pages.')
        ]]
    ];
    const modes = ['Home', 'Reading', 'Sleep'];
    const previous = t('이전', 'Previous'), next = t('다음', 'Next');
    const select = (name, label, options) => `<label>${label}<select name="${name}">${options.map(
        ([id, text]) => `<option value="${id}">${text}</option>`).join('')}</select></label>`;
    stage.innerHTML = `
        <div class="pd-model">${select('device', t('리더기', 'Reader'), models.map(m => [m.id,t(m.name_ko,m.name)]))}
        <span class="pd-details"></span></div>
        <div class="pd-desk"><div class="pd-case">
            <div class="pd-screen" tabindex="0" role="group" aria-live="polite"></div>
            <div class="pd-keys">
                <button data-action="prev" aria-label="${previous}">‹</button>
                <button data-action="open"></button>
                <button data-action="next" aria-label="${next}">›</button>
            </div>
        </div></div>
        <div class="pd-settings">
            <div class="pd-modes">${modes.map(m => `<button data-action="${m}">${m}</button>`).join('')}</div>
            ${select('layout', t('홈 화면', 'Home layout'), Object.entries(layouts).map(([id,[,title]]) => [id,title]))}
            ${select('sleep', t('잠자기 화면', 'Sleep layout'), [['cover',t('책 표지','Book cover')],['brief','Daily Brief']])}
            ${select('size', t('글자 크기', 'Text size'), [['1',t('작게','Small')],['2',t('보통','Medium')],['3',t('크게','Large')]])}
            <label>${t('전면 조명 효과','Frontlight effect')}<input name="light" type="range" min="0" max="100"></label>
            ${select('compare',t('다른 기기와 비교','Compare with'),[['off',t('한 대만 보기','Single reader')],...models.map(m => [m.id,t(m.name_ko,m.name)])])}
            <p class="pd-hint"></p>
            <div class="pd-tools"><button data-action="share">${t('링크 복사','Copy link')}</button>
            <button data-action="reset">${t('초기화','Reset')}</button></div>
            <output aria-live="polite"></output>
        </div>
        <small>${t('개발 중인 화면을 체험하는 데모입니다. 홈 화면은 X3 렌더링을 활용했습니다. 외형, 버튼 배치, 독서·잠자기 화면과 조명은 예시이며 실제 기기에 연결하지 않습니다.','Development preview using X3 Home renders. Cases, controls, reading and sleep screens and lighting are illustrative. No reader is connected.')}</small>`;
    const $ = selector => stage.querySelector(selector);
    const screen = $('.pd-screen');
    const fields = Object.fromEntries([...stage.querySelectorAll('[name]')].map(el => [el.name,el]));
    const {device,layout,sleep,size,light,compare} = fields;
    let mode, book, page, model, shareURL;
    function restore(params) {
        for (const [key, fallback] of Object.entries({device:'x4',layout:'focus',sleep:'cover',size:'2',light:'0',compare:'off'})) {
            const field = fields[key];
            field.value = params.get(key) || fallback;
            if (!field.value) field.value = fallback;
        }
        mode = modes.find(m => m.toLowerCase() === params.get('mode')) || 'Home';
        book = params.get('book') === '1' ? 1 : 0;
        if (book && layout.value !== 'focus') layout.value = 'focus';
        page = [0,1,2].find(n => String(n) === params.get('page')) || 0;
        render();
    }
    function render() {
        model = models.find(m => m.id === device.value);
        for (const option of compare.options) option.disabled = option.value === model.id;
        if (compare.value === model.id) compare.value = 'off';
        const other = models.find(m => m.id === compare.value);
        const reading = mode === 'Reading', home = mode === 'Home';
        const [title, pages] = books[book];
        const [frame, name] = layouts[layout.value];
        const status = model.released ? t('현재 지원','Supported') : t('지원 예정 · 개발 중','Planned · In development');
        $('.pd-details').textContent = [status,model.inches+'″',model.width+' × '+model.height,
            model.touch ? t('터치와 버튼','Touch + buttons') : t('버튼','Buttons')].join(' · ');
        $('.pd-desk').dataset.reader = model.id;
        screen.style.aspectRatio = model.width + '/' + model.height;
        screen.style.setProperty('--light', model.frontlight ? light.value/100 : 0);
        screen.style.setProperty('--size', 5 + Number(size.value) + 'cqw');
        screen.classList.toggle('pd-touch',model.touch);
        for (const [field,show] of [[layout,home],[sleep,mode==='Sleep'],[size,reading],[light,model.frontlight]]) {
            field.parentElement.hidden = !show;
        }
        for (const button of stage.querySelectorAll('.pd-modes button')) {
            button.setAttribute('aria-pressed',button.dataset.action === mode);
        }
        const open = home ? t('책 열기','Open book') : reading ? 'Home' : t('깨우기','Wake');
        $('[data-action=open]').textContent = open;
        const frameImage = (id,alt) => `<img src="${base}reader-${id}.webp" alt="${alt}" draggable="false">`;
        if (home) {
            screen.innerHTML = frameImage(frame === 0 ? book : frame, name + ' · ' + title);
        } else if (reading) {
            screen.innerHTML = `<div class="pd-page"><b>${title}</b><div>${pages[page]}</div><span>${page+1} / 3</span></div>`;
        } else {
            screen.innerHTML = sleep.value === 'cover'
                ? `<div class="pd-cover">${frameImage(book,title)}</div>`
                : `<div class="pd-page pd-brief"><b>Daily Brief</b><strong>10:08</strong>18° · ${t('맑음','Clear')}<hr>10:30 · ${t('독서 모임','Book club')}<hr>${title} · ${page+1} / 3</div>`;
        }
        const hint = reading ? t('화살표로 페이지를 넘겨 보세요.','Use the arrows to turn pages.') :
            home ? t('화살표로 두 권의 예제 책을 바꿔 보세요.','Use the arrows to switch between two sample books.') :
            t('화살표로 잠자기 화면을 바꿔 보세요.','Use the arrows to switch sleep screens.');
        $('.pd-hint').textContent = hint + (model.touch ? t(' 화면을 좌우로 밀거나 가운데를 눌러 보세요.',' Swipe or tap the center of the screen.') : '');
        $('output').textContent = '';
        $('.pd-comparison')?.remove();
        stage.classList.toggle('pd-pair',!!other);
        if (other) {
            const panel = document.createElement('div');
            panel.className = 'pd-comparison';
            panel.dataset.reader = other.id;
            const copy = screen.cloneNode(true);
            copy.removeAttribute('tabindex');
            copy.removeAttribute('aria-live');
            copy.classList.remove('pd-touch');
            copy.style.aspectRatio = other.width + '/' + other.height;
            copy.style.setProperty('--light',other.frontlight && model.frontlight ? light.value/100 : 0);
            const shell = document.createElement('div');
            shell.className = 'pd-case';
            shell.append(copy);
            panel.append(shell);
            const caption = document.createElement('span');
            caption.textContent = t(other.name_ko,other.name) + ' · ' + other.inches + '″ · ' +
                (other.released ? t('현재 지원','Supported') : t('지원 예정','Planned'));
            panel.append(caption);
            $('.pd-desk').append(panel);
        }
        const params = new URLSearchParams({device:model.id,compare:compare.value,layout:layout.value,mode:mode.toLowerCase(),
            book,page,size:size.value,sleep:sleep.value,light:light.value});
        shareURL = new URL(full ? location.href : 'playground/',location.href);
        shareURL.search = params;
        if (full && location.protocol !== 'file:') {
            history.replaceState(null,'',shareURL);
            const language = document.querySelector('.site-header .language');
            if (language) language.search = params;
        } else expand.href = shareURL;
    }
    function move(step) {
        if (mode === 'Home') {
            book = 1-book;
            page = 0;
            layout.value = 'focus';
        } else if (mode === 'Reading') page = (page+step+3)%3;
        else sleep.value = sleep.value === 'cover' ? 'brief' : 'cover';
        render();
    }
    function openBook() {
        mode = mode === 'Home' ? 'Reading' : 'Home';
        render();
    }
    stage.addEventListener('click',async event => {
        const action = event.target.closest('button')?.dataset.action;
        if (modes.includes(action)) { mode = action; render(); }
        else if (action === 'open') openBook();
        else if (action === 'next' || action === 'prev') move(action === 'next' ? 1 : -1);
        else if (action === 'reset') restore(new URLSearchParams());
        else if (action === 'share') {
            try {
                await navigator.clipboard.writeText(shareURL.href);
                $('output').textContent = t('링크를 복사했습니다.','Link copied.');
            } catch { $('output').textContent = shareURL.href; }
        }
    });
    stage.addEventListener('input',event => {
        if (event.target === layout && layout.value !== 'focus' && book) { book = 0; page = 0; }
        render();
    });
    screen.addEventListener('keydown',event => {
        if (!['ArrowLeft','ArrowRight','Enter'].includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'Enter') openBook();
        else move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    let start;
    screen.onpointerdown = e => {
        if (!model.touch || !e.isPrimary) return;
        screen.setPointerCapture(e.pointerId);
        start = e.clientX;
    };
    screen.onpointercancel = () => { start = undefined; };
    screen.onpointerup = e => {
        if (start === undefined || !e.isPrimary) return;
        const dx = e.clientX-start;
        start = undefined;
        const x = (e.clientX-screen.getBoundingClientRect().left)/screen.clientWidth;
        if (Math.abs(dx)>25) move(dx<0 ? 1 : -1);
        else if (x<.3 || x>.7) move(x<.3 ? -1 : 1);
        else openBook();
    };
    restore(new URLSearchParams(location.search));
})();
