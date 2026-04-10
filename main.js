document.addEventListener('DOMContentLoaded', () => {
  const boardEl = document.getElementById('chessboard');
  const sizeInput = document.getElementById('board-size');
  const sizeVal = document.getElementById('size-val');
  const speedInput = document.getElementById('speed');

  const statRow = document.getElementById('stat-row');
  const statCol = document.getElementById('stat-col');
  const statAttempts = document.getElementById('stat-attempts');
  const statSolutions = document.getElementById('stat-solutions');

  let n = parseInt(sizeInput.value);
  let attempts = 0;
  
  let animationQueue = [];
  let isPlaying = false;
  let currentFrame = 0;
  let timerId = null;

  function createBoard(size) {
    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.id = `cell-${r}-${c}`;
        
        if ((r + c) % 2 === 0) {
           cell.classList.add('light');
        } else {
           cell.classList.add('dark');
        }

        boardEl.appendChild(cell);
      }
    }
  }

  function getCell(r, c) { return document.getElementById(`cell-${r}-${c}`); }

  function updateExplanation(text) {
    document.querySelector('#explanation-box p').textContent = text;
  }

  function generateAnimations(size) {
    animationQueue = [];
    let board = Array.from({length: size}, () => Array(size).fill(0));
    let solutionsCount = 0;
    
    function isSafe(row, col) {
      for (let i = 0; i < row; i++) if (board[i][col] === 1) return false;
      for (let i = row, j = col; i >= 0 && j >= 0; i--, j--) if (board[i][j] === 1) return false;
      for (let i = row, j = col; i >= 0 && j < size; i--, j++) if (board[i][j] === 1) return false;
      return true;
    }

    function solveUtil(row) {
      if (row >= size) {
        solutionsCount++;
        animationQueue.push({ type: 'solution', count: solutionsCount, board: board.map(r => [...r]) });
        return;
      }
      for (let col = 0; col < size; col++) {
        animationQueue.push({ type: 'check', r: row, c: col });
        if (isSafe(row, col)) {
          animationQueue.push({ type: 'place', r: row, c: col });
          board[row][col] = 1;
          solveUtil(row + 1);
          board[row][col] = 0;
          animationQueue.push({ type: 'remove', r: row, c: col });
        }
      }
    }
    solveUtil(0);
  }

  function clearBoardQueens() {
    document.querySelectorAll('.queen').forEach(q => q.remove());
    document.querySelectorAll('.cell').forEach(c => {
      c.classList.remove('safe', 'attacked', 'highlight', 'backtrack');
    });
  }

  function renderFrame(index) {
    if (index >= animationQueue.length) {
      isPlaying = false;
      updateExplanation('Visualization complete!');
      return;
    }
    const frame = animationQueue[index];
    attempts++;
    statAttempts.textContent = attempts;
    
    if (frame.r !== undefined) statRow.textContent = frame.r + 1;
    if (frame.c !== undefined) statCol.textContent = frame.c + 1;

    document.querySelectorAll('.cell').forEach(c => c.classList.remove('highlight', 'attacked', 'backtrack'));

    const cell = frame.r !== undefined ? getCell(frame.r, frame.c) : null;

    if (frame.type === 'check') {
      cell.classList.add('highlight');
      updateExplanation(`Checking if Row ${frame.r+1}, Col ${frame.c+1} is safe...`);
    } else if (frame.type === 'place') {
      const q = document.createElement('span');
      q.textContent = '♛';
      q.classList.add('queen');
      cell.appendChild(q);
      cell.classList.add('safe');
      updateExplanation(`Safe! Placed queen at Row ${frame.r+1}, Col ${frame.c+1}.`);
    } else if (frame.type === 'remove') {
      const q = cell.querySelector('.queen');
      if(q) q.remove();
      cell.classList.add('backtrack');
      updateExplanation(`Backtracking from Row ${frame.r+1}, Col ${frame.c+1}.`);
    } else if (frame.type === 'solution') {
      statSolutions.textContent = frame.count;
      updateExplanation(`Found Solution #${frame.count}! Displaying...`);
      clearBoardQueens();
      for(let i=0; i<n; i++) {
        for(let j=0; j<n; j++) {
           if(frame.board[i][j] === 1) {
             const cEl = getCell(i, j);
             const q = document.createElement('span');
             q.textContent = '♛';
             q.classList.add('queen');
             cEl.appendChild(q);
             cEl.classList.add('safe');
           }
        }
      }
    }
  }

  function fastForwardTo(targetFrame) {
    if(targetFrame < 0) return;
    clearBoardQueens();
    for(let i = 0; i <= targetFrame; i++) {
       const frame = animationQueue[i];
       if(frame.type === 'solution') continue; 
       const cell = frame.r !== undefined ? getCell(frame.r, frame.c) : null;
       
       if (frame.type === 'place') {
          const q = document.createElement('span');
          q.textContent = '♛';
          q.classList.add('queen');
          cell.appendChild(q);
       } else if (frame.type === 'remove') {
          const q = cell.querySelector('.queen');
          if(q) q.remove();
       }
    }
    renderFrame(targetFrame);
  }

  function playVisualization() {
    if(animationQueue.length === 0) generateAnimations(n);
    if (currentFrame >= animationQueue.length) currentFrame = 0;
    
    isPlaying = true;
    updateExplanation('Visualization running...');
    
    function loop() {
      if(!isPlaying) return;
      renderFrame(currentFrame);
      currentFrame++;
      const speedVal = parseInt(speedInput.value);
      const delayMs = Math.max(20, 1000 - (speedVal * 180));
      timerId = setTimeout(loop, delayMs);
    }
    loop();
  }

  function pauseVisualization() {
    isPlaying = false;
    clearTimeout(timerId);
    updateExplanation('Visualization paused.');
  }

  sizeInput.addEventListener('input', (e) => {
    n = parseInt(e.target.value);
    sizeVal.textContent = n === 8 ? '8 (Standard)' : n;
    
    pauseVisualization();
    attempts = 0;
    currentFrame = 0;
    animationQueue = [];
    statRow.textContent = '-';
    statCol.textContent = '-';
    statAttempts.textContent = '0';
    statSolutions.textContent = '0';
    updateExplanation(`Board resized to ${n}x${n}. Click Play to watch the algorithm!`);
    createBoard(n);
  });

  document.getElementById('btn-play').addEventListener('click', () => { if(!isPlaying) playVisualization(); });
  document.getElementById('btn-pause').addEventListener('click', pauseVisualization);

  document.getElementById('btn-next').addEventListener('click', () => {
    pauseVisualization();
    if(animationQueue.length === 0) generateAnimations(n);
    renderFrame(currentFrame);
    if (currentFrame < animationQueue.length) currentFrame++;
  });

  document.getElementById('btn-prev').addEventListener('click', () => {
    pauseVisualization();
    if (currentFrame > 0) {
      currentFrame--;
      fastForwardTo(currentFrame);
    }
  });

  document.getElementById('btn-solve').addEventListener('click', () => {
    pauseVisualization();
    if(animationQueue.length === 0) generateAnimations(n);
    let solIndex = animationQueue.findIndex((f, idx) => f.type === 'solution' && idx >= currentFrame);
    if(solIndex === -1) solIndex = animationQueue.findIndex(f => f.type === 'solution'); 
    
    if(solIndex !== -1) {
      fastForwardTo(solIndex);
      currentFrame = solIndex + 1;
    } else {
      updateExplanation('No solutions found for this board size!');
    }
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    pauseVisualization();
    attempts = 0;
    currentFrame = 0;
    statRow.textContent = '-';
    statCol.textContent = '-';
    statAttempts.textContent = '0';
    statSolutions.textContent = '0';
    updateExplanation(`Board reset. Click Play to start from beginning.`);
    clearBoardQueens();
  });

  const themeSelect = document.getElementById('theme-select');
  if (themeSelect) {
    themeSelect.addEventListener('change', (e) => {
      if (e.target.value === 'neon') {
        document.documentElement.setAttribute('data-theme', 'neon');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    });
    // Set default theme from dropdown if not realistic
    if (themeSelect.value === 'neon') {
        document.documentElement.setAttribute('data-theme', 'neon');
    }
  }

  createBoard(n);
  updateExplanation('Welcome! Select the board size and click Play to see how N-Queens works algorithmically. (Default is Standard 8x8)');
});
