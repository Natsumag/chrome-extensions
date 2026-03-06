import { ACTION_GET_STORY_POINTS } from './constants';

const STORAGE_KEY = 'storyPointCounter';

const reloadBtn = document.getElementById('reload-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLDivElement;
const sprintsContainer = document.getElementById('sprints-container') as HTMLDivElement;

interface Sprint {
  name: string;
  points: number;
}

type Offsets = Record<string, string>;

interface StorageData {
  offsets: Offsets;
}

const JIRA_BACKLOG_URL_PATTERN = /atlassian\.net\/jira\/software.*\/backlog/;

function showStatus(message: string, type: 'info' | 'error' = 'info'): void {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function hideStatus(): void {
  statusEl.className = 'status hidden';
}

function parseOffset(value: string): number {
  const str = (value || '').trim();
  if (!str) {
    return 0;
  }
  if (!/^[\d.+\- ]+$/.test(str)) {
    return NaN;
  }
  return str.split('+').reduce((acc, part) => {
    const val = parseFloat(part.trim());
    return isNaN(val) ? acc : acc + val;
  }, 0);
}

function formatSP(val: number): string {
  return val % 1 === 0 ? String(val) : val.toFixed(1);
}

async function loadOffsets(): Promise<Offsets> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      const data = result[STORAGE_KEY] as StorageData | undefined;
      resolve(data?.offsets ?? {});
    });
  });
}

async function saveOffsets(offsets: Offsets): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: { offsets } }, resolve);
  });
}

function renderSprints(sprints: Sprint[], offsets: Offsets): void {
  sprintsContainer.innerHTML = '';

  for (const sprint of sprints) {
    const offsetVal = offsets[sprint.name] ?? '';
    const offset = parseOffset(offsetVal);
    const net = isNaN(offset) ? null : sprint.points - offset;

    const block = document.createElement('div');
    block.className = 'sprint-block';
    block.innerHTML = `
      <div class="sprint-name">${sprint.name}</div>
      <div class="sprint-row">
        <span class="label">合計 SP</span>
        <span class="value">${formatSP(sprint.points)}</span>
      </div>
      <div class="sprint-row deduction-row">
        <label class="label">着手分 SP（除外）</label>
        <input class="input deduction-input" type="text" placeholder="例: 30+10" value="${offsetVal}" data-sprint="${sprint.name}" />
      </div>
      <div class="sprint-row net-row">
        <span class="label">正味 SP</span>
        <span class="value net-value">${net !== null ? formatSP(net) : '-'}</span>
      </div>
    `;
    sprintsContainer.appendChild(block);
  }

  registerOffsetListeners(sprints, offsets);
}

function registerOffsetListeners(sprints: Sprint[], offsets: Offsets): void {
  sprintsContainer.querySelectorAll<HTMLInputElement>('.deduction-input').forEach((input) => {
    input.addEventListener('input', async () => {
      const sprintName = input.dataset['sprint']!;
      const block = input.closest('.sprint-block')!;
      const netEl = block.querySelector<HTMLSpanElement>('.net-value')!;
      const sprint = sprints.find((s) => s.name === sprintName)!;

      const offset = parseOffset(input.value);
      const net = isNaN(offset) ? null : sprint.points - offset;
      netEl.textContent = net !== null ? formatSP(net) : '-';

      offsets[sprintName] = input.value;
      await saveOffsets(offsets);
    });
  });
}

async function fetchStoryPoints(): Promise<void> {
  showStatus('集計中...');
  reloadBtn.disabled = true;
  sprintsContainer.innerHTML = '';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab || !tab.url || !JIRA_BACKLOG_URL_PATTERN.test(tab.url)) {
      showStatus('Jira Cloudのバックログページを開いてください');
      return;
    }

    const response = await chrome.tabs.sendMessage(tab.id!, { action: ACTION_GET_STORY_POINTS });

    if (!response || !response.success) {
      showStatus('エラー: ' + (response.error), 'error');
      return;
    }

    const { sprints } = response.data as { sprints: Sprint[] };
    const offsets = await loadOffsets();
    renderSprints(sprints, offsets);
    hideStatus();
  } catch (e) {
    showStatus('エラー: ' + (e as Error).message, 'error');
  } finally {
    reloadBtn.disabled = false;
  }
}

// ボタン押下で起動
reloadBtn.addEventListener('click', fetchStoryPoints);

fetchStoryPoints();
