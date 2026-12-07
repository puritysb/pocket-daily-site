(() => {
    const root = document.querySelector('.pd-demo');
    if (!root) return;
    const models = JSON.parse(root.dataset.models);
    const base = new URL('assets/playground/', document.currentScript.src);
    const t = (ko, en) => document.documentElement.lang === 'ko' ? ko : en;
    const stage = root.querySelector('.pd-stage');
    const expand = root.querySelector('.pd-expand');
    const full = !!root.querySelector('h1');
    const layouts = {
        focus: 'Reading Focus', 'book-clock': 'Book + Clock', 'book-agenda': 'Book + Agenda',
        'book-weather': 'Book + Weather', list: 'Reading List', calendar: 'Calendar',
        dashboard: 'Clock, Calendar & Book'
    };
    const books = ['Pride and Prejudice', 'A Small Garden'];
    // Enclosure width/height in mm. Side positions are fractions of the enclosure.
    const cases = {
        x4: [69,114,'right',74/800,'right',385/800,465/800,'four'],
        x3: [63.7,97.6,'top',473/528,'opposed',194/792,194/792,'rockers'],
        'x4-classic': [69,114,'right',.13,'opposed',.34,.34,'rockers'],
        'x4-pro': [69,111,'right',.13,'opposed',.34,.34,'home'],
        sticky: [65.5,106,'right',.155,'right',.36,.49,'none'],
        'a4-frontlight': [68.1,99.2,'top',.74,'right',.267,.38,'none'],
        'a4-lite': [68.1,99.2,'top',.74,'right',.267,.38,'none']
    };
    const modes = ['Home', 'Reading', 'Sleep'];
    const previous = t('이전', 'Previous'), next = t('다음', 'Next');
    const select = (name, label, options) => `<label>${label}<select name="${name}">${options.map(
        ([id, text]) => `<option value="${id}">${text}</option>`).join('')}</select></label>`;
    stage.innerHTML = `
        <div class="pd-model">${select('device', t('리더기', 'Reader'), models.map(m => [m.id,t(m.name_ko,m.name)]))}
        <span class="pd-details"></span></div>
        <div class="pd-desk"><div class="pd-unit">
            <div class="pd-case"><div class="pd-screen" tabindex="0" role="group" aria-live="polite"></div></div>
            <span class="pd-caption"></span>
        </div></div>
        <div class="pd-settings">
            <div class="pd-modes">${modes.map(m => `<button data-action="${m}">${m}</button>`).join('')}</div>
            ${select('layout', t('홈 화면', 'Home layout'), Object.entries(layouts))}
            ${select('sleep', t('잠자기 화면', 'Sleep layout'), [['cover',t('책 표지','Book cover')],['brief','Daily Brief']])}
            ${select('size', t('글자 크기', 'Text size'), [['1',t('작게','Small')],['2',t('보통','Medium')],['3',t('크게','Large')]])}
            <label>${t('전면 조명 효과','Frontlight effect')}<input name="light" type="range" min="0" max="100"></label>
            ${select('compare',t('다른 기기와 비교','Compare with'),[['off',t('한 대만 보기','Single reader')],...models.map(m => [m.id,t(m.name_ko,m.name)])])}
            <div class="pd-keys">
                <button data-action="prev" aria-label="${previous}">‹</button>
                <button data-action="open"></button>
                <button data-action="next" aria-label="${next}">›</button>
            </div>
            <p class="pd-hint"></p>
            <div class="pd-tools"><button data-action="share">${t('링크 복사','Copy link')}</button>
            <button data-action="reset">${t('초기화','Reset')}</button></div>
            <output aria-live="polite"></output>
        </div>
        <small>${t('홈과 잠자기 화면은 Pocket Daily 펌웨어의 공용 렌더러로 만들었습니다. 독서 화면은 모델별 CrossPoint 시뮬레이터에서 캡처한 영문 예제입니다. 버튼 위치와 조명은 근사치이며 실제 기기에 연결하지 않습니다.','Home and Sleep use the shared Pocket Daily firmware renderer. Reading shows English samples captured in each model’s CrossPoint simulator. Control positions and lighting are approximate. No device is connected.')}</small>`;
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
        page = [0,1,2].find(n => String(n) === params.get('page')) || 0;
        render();
    }
    function paint(unit, profile, frame, description) {
        const shell = unit.querySelector('.pd-case');
        const panel = unit.querySelector('.pd-screen');
        const [width,height,powerEdge,powerAt,sides,prevAt,nextAt,front] = cases[profile.id];
        const panelWidth = Number(profile.inches)*25.4*profile.width/Math.hypot(profile.width,profile.height);
        const inset = (width-panelWidth)/2;
        const top = Math.min(inset, (height-panelWidth*profile.height/profile.width)*.36);
        unit.dataset.reader = profile.id;
        shell.style.width = width/69*100 + '%';
        shell.style.aspectRatio = width + '/' + height;
        panel.style.width = panelWidth/width*100 + '%';
        panel.style.top = top/height*100 + '%';
        panel.style.aspectRatio = profile.width + '/' + profile.height;
        panel.style.setProperty('--light',profile.frontlight ? light.value/100 : 0);
        panel.classList.toggle('pd-touch',profile.touch);
        const file = profile.frames[frame];
        if (!file) throw new Error('Missing playground frame ' + frame);
        if (panel.dataset.frame !== file) {
            const img = new Image(profile.width,profile.height);
            img.alt = description;
            img.draggable = false;
            img.src = base + file + '.webp';
            panel.replaceChildren(img);
            panel.dataset.frame = file;
        }
        const caption = unit.querySelector('.pd-caption');
        caption.textContent = t(profile.name_ko,profile.name) + ' · ' + profile.inches + '″' +
            (profile.released ? '' : t(' · 지원 예정',' · Planned'));
        const keyState = profile.id + mode;
        if (shell.dataset.model === keyState) return;
        shell.dataset.model = keyState;
        shell.querySelectorAll('.pd-hardware').forEach(el => el.remove());
        const key = (action,edge,at,label,symbol='') => {
            const el = document.createElement('button');
            el.className = 'pd-hardware pd-' + edge;
            el.style.setProperty('--at',at*100 + '%');
            el.dataset.action = action;
            el.title = label;
            el.setAttribute('aria-label',label);
            el.textContent = symbol;
            shell.append(el);
        };
        // X3 and original X4 landmarks come from the portrait panel in HomeDrawing / PowerWakeCue.
        const panelAt = point => (top + point*panelWidth*profile.height/profile.width)/height;
        const pageAt = point => ['x3','x4'].includes(profile.id) ? panelAt(point) : point;
        const powerPosition = profile.id === 'x3' ? (inset+powerAt*panelWidth)/width :
            profile.id === 'x4' ? panelAt(powerAt) : powerAt;
        key('power',powerEdge,powerPosition,profile.id === 'sticky' ?
            t('짧게 눌러 확인, 길게 눌러 잠자기','Press to confirm, hold to sleep') : t('잠자기 / 깨우기','Sleep / wake'));
        key('prev',sides === 'opposed' ? 'left' : 'right',pageAt(prevAt),previous);
        key('next','right',pageAt(nextAt),next);
        if (front === 'home') key('Home','home-key',.5,'Home','○');
        if (front === 'none' || front === 'home') return;
        const centers = profile.id === 'x3' ? [91,207,321,437] : [78,183,298,403];
        const labels = mode === 'Reading' ? [t('뒤로','Back'),t('확인','Confirm'),previous,next] :
            ['Home',t('확인','Confirm'),t('서재','Library'),t('동기화 안내','About sync')];
        centers.forEach((x,i) => key(['back','confirm','views','sync'][i], front,
            (inset + panelWidth*x/profile.width)/width, labels[i], ['‹','●','−','＋'][i]));
    }

    function render() {
        model = models.find(m => m.id === device.value);
        for (const option of compare.options) option.disabled = option.value === model.id;
        if (compare.value === model.id) compare.value = 'off';
        const other = models.find(m => m.id === compare.value);
        const reading = mode === 'Reading', home = mode === 'Home';
        const title = books[book];
        const name = layouts[layout.value];
        const status = model.released ? t('현재 지원','Supported') : t('지원 예정 · 개발 중','Planned · In development');
        $('.pd-details').textContent = [status,model.inches+'″',model.width+' × '+model.height,
            model.touch ? t('터치와 버튼','Touch + buttons') : t('버튼','Buttons')].join(' · ');
        for (const [field,show] of [[layout,home],[sleep,mode==='Sleep'],[size,reading],[light,model.frontlight || other?.frontlight]]) {
            field.parentElement.hidden = !show;
        }
        for (const button of stage.querySelectorAll('.pd-modes button')) {
            button.setAttribute('aria-pressed',button.dataset.action === mode);
        }
        const open = home ? t('책 열기','Open book') : reading ? 'Home' : t('깨우기','Wake');
        $('[data-action=open]').textContent = open;
        const frame = reading ? 'read'+book+size.value+page :
            home ? layout.value + (layout.value === 'calendar' ? 0 : book) : sleep.value;
        const description = reading ? title + ' · ' + (page+1) + ' / 3' :
            home ? name + (layout.value === 'calendar' ? '' : ' · '+title) : 'Sleep · '+sleep.value;
        paint($('.pd-unit'),model,frame,description);
        const hint = reading ? t('예제 세 쪽 중 ','Sample page ') + (page+1) + ' / 3 · ' + title :
            home ? t('본체 옆 버튼으로 책을 바꾸고 확인 또는 책 열기를 누르세요.','Use the side keys to select a book, then confirm or choose Open book.') :
            t('잠자기 예시는 첫 번째 책을 사용합니다. 전원 버튼으로 깨워 보세요.','Sleep shows the first sample book. Press power to wake.');
        $('.pd-hint').textContent = hint + (model.touch && mode !== 'Sleep' ? t(' 화면을 밀거나 가운데를 눌러 보세요.',' Swipe or tap the center.') : '');
        $('output').textContent = '';
        stage.classList.toggle('pd-pair',!!other);
        let comparison = $('.pd-comparison');
        if (!other) comparison?.remove();
        else {
            if (!comparison) {
                comparison = document.createElement('div');
                comparison.className = 'pd-unit pd-comparison';
                comparison.innerHTML = '<div class="pd-case"><div class="pd-screen"></div></div><span class="pd-caption"></span>';
                $('.pd-desk').append(comparison);
            }
            paint(comparison,other,frame,description);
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
            if (layout.value === 'calendar') layout.value = 'focus';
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
        else if (action === 'power') {
            const sticky = event.target.closest('.pd-unit').dataset.reader === 'sticky';
            if (sticky && mode !== 'Sleep' && event.detail && performance.now()-powerDown < 600) openBook();
            else { mode = mode === 'Sleep' ? 'Home' : 'Sleep'; render(); }
        }
        else if (action === 'back') { mode = 'Home'; render(); }
        else if (action === 'confirm' || action === 'open') openBook();
        else if (action === 'views' || action === 'sync') {
            if (mode === 'Reading') move(action === 'views' ? -1 : 1);
            else if (action === 'views') {
                mode = 'Home';
                layout.value = 'list';
                render();
            } else $('output').textContent = t('체험에서는 실제 기기와 동기화하지 않습니다.','Sync is unavailable in this demo.');
        }
        else if (action === 'next' || action === 'prev') move(action === 'next' ? 1 : -1);
        else if (action === 'reset') restore(new URLSearchParams());
        else if (action === 'share') {
            try {
                await navigator.clipboard.writeText(shareURL.href);
                $('output').textContent = t('링크를 복사했습니다.','Link copied.');
            } catch { $('output').textContent = shareURL.href; }
        }
    });
    stage.addEventListener('input',render);
    screen.addEventListener('keydown',event => {
        if (!['ArrowLeft','ArrowRight','Enter'].includes(event.key)) return;
        event.preventDefault();
        if (event.key === 'Enter') openBook();
        else move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    const desk = $('.pd-desk');
    let start, powerDown = 0;
    desk.onpointerdown = e => {
        if (e.target.closest('[data-action=power]')) powerDown = performance.now();
        const panel = e.target.closest('.pd-touch');
        if (!panel || !e.isPrimary) return;
        panel.setPointerCapture(e.pointerId);
        start = {x:e.clientX, y:e.clientY, panel, id:e.pointerId};
    };
    desk.onpointercancel = () => { start = undefined; };
    desk.onpointerup = e => {
        if (!start || e.pointerId !== start.id) return;
        const {panel,x,y} = start;
        start = undefined;
        const dx = e.clientX-x;
        const fraction = (x-panel.getBoundingClientRect().left)/panel.clientWidth;
        if (y-e.clientY > 36 && Math.abs(dx)<30) { mode = 'Home'; render(); }
        else if (Math.abs(dx)>25) move(dx<0 ? 1 : -1);
        else if (fraction<.3 || fraction>.7) move(fraction<.3 ? -1 : 1);
        else openBook();
    };
    restore(new URLSearchParams(location.search));
})();
