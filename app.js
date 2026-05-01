// ============================================
// 我的日记本:逻辑代码
// ============================================

// localStorage(浏览器本地存储)里存日记用的"钥匙"
// localStorage 是浏览器自带的小仓库,关掉网页数据也还在,
// 用 key/value(钥匙/内容)的方式存,我们这里钥匙叫 'my-diary-data'
const STORAGE_KEY = 'my-diary-data';
const THEME_KEY = 'my-diary-theme';   // 夜间/白天主题选择存这个 key


// ---------- 数据读写函数 ----------

// 读取所有日记,返回一个数组
function loadDiaries() {
  const text = localStorage.getItem(STORAGE_KEY);
  // 第一次打开,还什么都没存过 → 返回空数组
  if (!text) return [];
  // JSON.parse:把存的字符串还原成数组/对象
  return JSON.parse(text);
}

// 保存所有日记(传入一个数组)
function saveDiaries(diaries) {
  // JSON.stringify:把数组/对象转成字符串才能存进 localStorage
  localStorage.setItem(STORAGE_KEY, JSON.stringify(diaries));
}


// ---------- 工具函数:把今天格式化成 "2026年5月1日" ----------

function formatToday() {
  const d = new Date();
  // getMonth() 返回 0-11,所以要 +1 才是真实月份
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}


// ---------- 视图切换 ----------

// 取得 3 个视图的元素(只取一次,后面反复用)
const viewList = document.querySelector('.view-list');
const viewDetail = document.querySelector('.view-detail');
const viewEdit = document.querySelector('.view-edit');

// 列表容器 + 空状态提示
const diaryList = document.querySelector('.diary-list');
const emptyState = document.querySelector('.empty-state');

// 详情页要填内容的几个元素
const detailMood = document.querySelector('.mood-large');
const detailTitle = document.querySelector('.detail-title');
const detailDate = document.querySelector('.detail-date');
const detailContent = document.querySelector('.detail-content');
// 6 个装饰元素(顺序与 HTML 里 deco-1 ~ deco-6 一致)
const decorations = document.querySelectorAll('.decoration');

// 单词卡的几个元素
const wordCard = document.querySelector('.word-card');
const wordMain = wordCard.querySelector('.word-main');
const wordMeaning = wordCard.querySelector('.word-meaning');
const wordExample = wordCard.querySelector('.word-example');

// 当前正在查看的日记 id(后面编辑、删除都靠它)
let currentDiaryId = null;

// 当前正在编辑的日记 id;null 表示是"新建"模式
let editingId = null;

// 卡片首次"落下"动画只在第一次渲染时播放,之后增删改不再重放
let cardsAnimated = false;


// ---------- 单词分配 ----------

// 给一篇日记分配一个词的索引(0 ~ WORDS.length - 1)
// 优先挑没用过的;如果都用过了,再随机一个(循环复习)
function assignWord() {
  // 收集所有已分配出去的索引
  const used = new Set(
    loadDiaries().map(d => d.wordIndex).filter(i => i !== undefined)
  );

  // 还有没用过的 → 在没用过的里面随机
  if (used.size < WORDS.length) {
    let idx;
    do {
      idx = Math.floor(Math.random() * WORDS.length);
    } while (used.has(idx));
    return idx;
  }

  // 200 个全用完了 → 随机挑一个(开始第二轮)
  return Math.floor(Math.random() * WORDS.length);
}

// 心情对应的装饰元素:每种心情给 6 个符号,分别填入 6 个装饰位置
const MOOD_DECORATIONS = {
  '😊': ['☀️', '☁️', '☀️', '☁️', '☁️', '☀️'],
  '🥰': ['💗', '💗', '💗', '💗', '💗', '💗'],
  '🤔': ['💡', '❓', '💡', '❓', '💡', '❓'],
  '😌': ['🍃', '🍃', '🍃', '🍃', '🍃', '🍃'],
  '😴': ['🌙', '✨', '✨', '🌙', '✨', '🌙'],
  '😢': ['💧', '💧', '💧', '💧', '💧', '💧'],
  '😡': ['🔥', '🔥', '🔥', '🔥', '🔥', '🔥']
};

// 显示某个视图,其他都隐藏
// 参数 name 取值:'list' / 'detail' / 'edit'
function showView(name) {
  viewList.hidden = (name !== 'list');
  viewDetail.hidden = (name !== 'detail');
  viewEdit.hidden = (name !== 'edit');
}


// ---------- 渲染列表:把 localStorage 里的日记画到页面上 ----------

function renderList() {
  const diaries = loadDiaries();

  // 先清空容器里的旧卡片(每次重画都从干净状态开始)
  diaryList.innerHTML = '';

  // 没有日记 → 显示空状态,隐藏列表
  if (diaries.length === 0) {
    emptyState.hidden = false;
    diaryList.hidden = true;
    return;
  }

  // 有日记 → 显示列表,隐藏空状态
  emptyState.hidden = true;
  diaryList.hidden = false;

  // 遍历日记数组,为每篇生成一张卡片
  // (数组本身就是倒序的,因为新日记是用 unshift 加到最前面的)
  diaries.forEach((diary, i) => {
    // 用 createElement 一个一个建,再用 textContent 填文字
    // 这样比 innerHTML 安全:用户标题里就算写了 <script>... 也不会被当成代码执行
    const card = document.createElement('article');
    card.className = 'diary-card';
    // 把日记 id 写到卡片的 data-id 属性上,点击时才能知道是哪一篇
    card.dataset.id = diary.id;

    // 只在首次加载时给卡片加"落下"动画,每张错开 60 毫秒
    if (!cardsAnimated) {
      card.classList.add('drop-in');
      card.style.animationDelay = `${i * 0.06}s`;
    }

    const moodSpan = document.createElement('span');
    moodSpan.className = 'mood';
    moodSpan.textContent = diary.mood;

    const cardBody = document.createElement('div');
    cardBody.className = 'card-body';

    const title = document.createElement('h2');
    title.className = 'diary-title';
    title.textContent = diary.title;

    const date = document.createElement('p');
    date.className = 'diary-date';
    date.textContent = diary.date;

    cardBody.appendChild(title);
    cardBody.appendChild(date);
    card.appendChild(moodSpan);
    card.appendChild(cardBody);

    diaryList.appendChild(card);
  });

  // 首次落下动画播完后,标记一下,以后渲染就不再重放
  cardsAnimated = true;
}


// ---------- 顶部提示条(toast):保存/删除后短暂显示 ----------

const toastEl = document.getElementById('toast');
let toastHideTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;

  // 重启动画:先去掉再加,触发重排
  toastEl.style.animation = 'none';
  void toastEl.offsetWidth;       // 读一下宽度强制浏览器重新计算样式
  toastEl.style.animation = '';

  // 1.5 秒后隐藏(动画时长一致)
  clearTimeout(toastHideTimer);
  toastHideTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 1500);
}


// ---------- 夜间/白天主题 ----------

// 应用主题:在 <html> 上加/去 .dark 类,顺便更新按钮图标
function applyTheme(theme) {
  const isDark = (theme === 'dark');
  document.documentElement.classList.toggle('dark', isDark);
  document.getElementById('btn-theme').textContent = isDark ? '☀️' : '🌙';
}

// 决定页面初次打开时用哪个主题
function getInitialTheme() {
  // 1. 用户上次主动选过 → 用上次的
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  // 2. 没选过 → 跟随系统(Windows 设了深色模式就用深色)
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// 页面加载就立刻应用初始主题
applyTheme(getInitialTheme());

// 切换按钮:点一次切一次,记忆到 localStorage
document.getElementById('btn-theme').addEventListener('click', () => {
  const isDark = document.documentElement.classList.contains('dark');
  const newTheme = isDark ? 'light' : 'dark';
  applyTheme(newTheme);
  localStorage.setItem(THEME_KEY, newTheme);
});


// ---------- 显示详情页 ----------

function showDetail(id) {
  // 在所有日记里找出 id 匹配的那一篇
  const diary = loadDiaries().find(d => d.id === id);
  if (!diary) return;  // 没找到(理论上不会发生),直接退出

  // 记住当前看的是哪一篇
  currentDiaryId = id;

  // 填入正文区域
  detailMood.textContent = diary.mood;
  detailTitle.textContent = diary.title;
  detailDate.textContent = diary.date;
  detailContent.textContent = diary.content;

  // 根据心情依次填入 6 个装饰元素(找不到对应心情就全留空)
  const symbols = MOOD_DECORATIONS[diary.mood] || ['', '', '', '', '', ''];
  decorations.forEach((el, i) => {
    el.textContent = symbols[i] || '';
  });

  // 填入单词卡
  // 旧日记没分配过词 → 现在补上一个,持久化回 localStorage
  if (diary.wordIndex === undefined) {
    diary.wordIndex = assignWord();
    const all = loadDiaries();
    const idx = all.findIndex(d => d.id === diary.id);
    if (idx !== -1) {
      all[idx].wordIndex = diary.wordIndex;
      saveDiaries(all);
    }
  }

  const word = WORDS[diary.wordIndex];
  if (word) {
    wordCard.classList.toggle('is-en', word.type === 'en');
    wordCard.classList.toggle('is-cn', word.type === 'cn');
    wordMain.textContent = word.word;
    wordMeaning.textContent = word.meaning;
    wordExample.textContent = word.example;
    wordCard.hidden = false;
  } else {
    wordCard.hidden = true;
  }

  showView('detail');
}


// ---------- 编辑表单的辅助函数 ----------

// 清空编辑表单(每次打开"写日记"时调用,免得留有上次内容)
function clearEditForm() {
  document.getElementById('title-input').value = '';
  document.getElementById('content-input').value = '';
  // 把所有心情单选框都取消选中
  document.querySelectorAll('input[name="mood"]').forEach(radio => {
    radio.checked = false;
  });
}


// ---------- 绑定按钮事件 ----------

// "+ 写日记" 按钮:进入"新建"模式
document.getElementById('btn-new').addEventListener('click', () => {
  editingId = null;        // 标记为新建
  clearEditForm();
  showView('edit');
});

// 详情页"编辑"按钮:进入"编辑"模式,把当前内容预填进表单
document.getElementById('btn-edit').addEventListener('click', () => {
  const diary = loadDiaries().find(d => d.id === currentDiaryId);
  if (!diary) return;

  editingId = diary.id;    // 标记正在编辑哪一篇

  // 把日记内容填进表单
  document.getElementById('title-input').value = diary.title;
  document.getElementById('content-input').value = diary.content;
  // 选中对应心情(找到 value 等于这个 emoji 的 radio,把它 checked)
  const moodRadio = document.querySelector(`input[name="mood"][value="${diary.mood}"]`);
  if (moodRadio) moodRadio.checked = true;

  showView('edit');
});

// 列表卡片:点击进入详情(用事件委托,只在容器上绑一次)
// closest:从被点击的元素往上找,直到找到匹配的卡片为止
diaryList.addEventListener('click', (event) => {
  const card = event.target.closest('.diary-card');
  if (!card) return;
  const id = Number(card.dataset.id);  // dataset 取出来是字符串,转成数字
  showDetail(id);
});

// 详情页"← 返回"按钮:回到列表
document.getElementById('btn-back').addEventListener('click', () => {
  showView('list');
});

// 详情页"删除"按钮:二次确认后真的删除
document.getElementById('btn-delete').addEventListener('click', () => {
  // confirm:浏览器原生的"确定 / 取消"弹窗
  const ok = confirm('确定要删除这篇日记吗?\n删除后无法恢复。');
  if (!ok) return;  // 点了"取消" → 什么都不做

  // filter:返回一个新数组,只留下"id 不等于当前这篇"的日记
  const diaries = loadDiaries().filter(d => d.id !== currentDiaryId);
  saveDiaries(diaries);

  renderList();
  showView('list');
  showToast('已删除');
});

// 编辑页"取消"按钮:不保存修改
// 新建模式 → 回列表;编辑模式 → 回详情页(数据没变,直接显示就行)
document.getElementById('btn-cancel').addEventListener('click', () => {
  if (editingId === null) {
    showView('list');
  } else {
    showView('detail');
  }
});

// 编辑页"保存"按钮:把日记存进 localStorage
document.getElementById('btn-save').addEventListener('click', () => {
  // 取出表单里的内容,trim() 去掉前后空格
  const title = document.getElementById('title-input').value.trim();
  const content = document.getElementById('content-input').value.trim();
  const moodInput = document.querySelector('input[name="mood"]:checked');
  const mood = moodInput ? moodInput.value : '';

  // 简单校验:三项都得有
  if (!mood) {
    alert('请选一个心情吧');
    return;
  }
  if (!title) {
    alert('给日记起个标题');
    return;
  }
  if (!content) {
    alert('内容还是空的哦');
    return;
  }

  const diaries = loadDiaries();

  if (editingId === null) {
    // 新建模式:组装新日记,加到数组最前面
    const newDiary = {
      id: Date.now(),         // 时间戳:1970 年到现在的毫秒数,不会重复,用作唯一编号
      title: title,
      content: content,
      mood: mood,
      date: formatToday(),
      wordIndex: assignWord()  // 给这篇日记分配一个永久绑定的词
    };
    diaries.unshift(newDiary);  // unshift:把元素加到数组最前面(对应 push 是加到最后)
  } else {
    // 编辑模式:找到原来那篇,只更新可改的字段(id 和 date 保留不动)
    const index = diaries.findIndex(d => d.id === editingId);
    if (index !== -1) {
      diaries[index].title = title;
      diaries[index].content = content;
      diaries[index].mood = mood;
    }
  }

  saveDiaries(diaries);
  renderList();  // 列表更新

  // 新建后看列表(看到刚加的条目);编辑后回详情页(看到改动效果)
  if (editingId === null) {
    showView('list');
    showToast('日记已保存 ✓');
  } else {
    showDetail(editingId);
    showToast('修改已保存 ✓');
  }
});


// ---------- 页面初次打开时:渲染一次列表 ----------

renderList();
