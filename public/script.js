document.addEventListener('DOMContentLoaded', () => {
    const boardDisplay = document.getElementById('board');
    const scoreDisplay = document.querySelector('#scoreBoard .scores');
    const bestScoreDisplay = document.querySelector('#bestscoreBoard .scores');
    const newGameBtn = document.getElementById('secondRowNewGame');
    const secondRowText = document.getElementById('secondRowText');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const width = 4;
    let score = 0;
    let bestScore = localStorage.getItem('bestScore') || 0;
    let hasWon = false;
    let tiles = [];

    bestScoreDisplay.innerText = bestScore;

    // --- 테마 관리 ---
    const themes = ['default', 'blue', 'dark'];
    let currentThemeIndex = 0;

    function setTheme(theme) {
        const themeIndex = themes.indexOf(theme);
        if (themeIndex !== -1) {
            currentThemeIndex = themeIndex;
        }
        document.body.dataset.theme = themes[currentThemeIndex];
        localStorage.setItem('theme', themes[currentThemeIndex]);
    }

    themeToggleBtn.addEventListener('click', () => {
        currentThemeIndex = (currentThemeIndex + 1) % themes.length;
        const nextTheme = themes[currentThemeIndex];
        setTheme(nextTheme);
    });

    // --- 상태 저장 및 불러오기 ---
    function saveState() {
        const gameState = {
            tiles: tiles.map(t => ({ row: t.row, col: t.col, value: t.value })),
            score: score,
            hasWon: hasWon
        };
        localStorage.setItem('gameState', JSON.stringify(gameState));
    }

    function loadState() {
        const savedState = localStorage.getItem('gameState');
        if (savedState) {
            const gameState = JSON.parse(savedState);
            score = gameState.score;
            hasWon = gameState.hasWon;
            tiles = gameState.tiles.map(tileData => {
                const newTile = { ...tileData, element: null, id: Date.now() + Math.random() };
                createTileElement(newTile);
                return newTile;
            });
            updateScore();
            updateSecondRowText();
            document.addEventListener('keydown', control);
            return true;
        }
        return false;
    }

    // --- 헬퍼 함수 ---
    const getPosition = (row, col) => {
        const boardPadding = 0.75; // Corresponds to 12px padding in CSS
        const tileGap = 0.75;      // Corresponds to 12px gap
        const tileSize = 4.5;      // Corresponds to 72px tile size
        return { 
            top: boardPadding + row * (tileSize + tileGap),
            left: boardPadding + col * (tileSize + tileGap)
        };
    };

    const createTileElement = (tile) => {
        const tileEl = document.createElement('div');
        tileEl.classList.add('row-inside');
        tileEl.setAttribute('data-value', tile.value);
        tile.element = tileEl;
        updateTileElement(tile);
        boardDisplay.appendChild(tileEl);
    };

    const updateTileElement = (tile) => {
        if (!tile.element) return;
        const { top, left } = getPosition(tile.row, tile.col);
        tile.element.style.top = `${top}rem`;
        tile.element.style.left = `${left}rem`;
        tile.element.innerHTML = `<span>${tile.value}</span>`;
        tile.element.className = 'row-inside';
        tile.element.classList.add(`tile-${tile.value}`);
    };

    // --- 게임 초기화 ---
    function createBoard() {
        tiles.forEach(t => t.element?.remove());
        tiles = [];
        score = 0;
        hasWon = false;
        secondRowText.innerText = "2048까지 도전하세요!";
        updateScore();
        updateSecondRowText();
        document.addEventListener('keydown', control);
        generateNewTile();
        generateNewTile();
        saveState();
    }

    function createBackgroundTiles() {
        if (boardDisplay.querySelectorAll('.tile-background').length === 0) {
            for (let i = 0; i < width * width; i++) {
                const bgSquare = document.createElement('div');
                bgSquare.classList.add('row-inside', 'tile-empty');
                const row = Math.floor(i / width), col = i % width;
                const { top, left } = getPosition(row, col);
                bgSquare.style.top = `${top}rem`;
                bgSquare.style.left = `${left}rem`;
                bgSquare.classList.add('tile-background');
                boardDisplay.appendChild(bgSquare);
            }
        }
    }

    // --- 타일 생성 및 관리 ---
    function generateNewTile() {
        const emptySpots = [];
        for (let r = 0; r < width; r++) {
            for (let c = 0; c < width; c++) {
                if (!tiles.some(t => t.row === r && t.col === c)) emptySpots.push({ row: r, col: c });
            }
        }
        if (emptySpots.length > 0) {
            const { row, col } = emptySpots[Math.floor(Math.random() * emptySpots.length)];
            const tileValue = Math.random() < 0.7 ? 2 : 4;
            const newTile = { row, col, value: tileValue, element: null, id: Date.now() + Math.random() };
            tiles.push(newTile);
            createTileElement(newTile);
            newTile.element.classList.add('tile-new');
            newTile.element.addEventListener('animationend', () => newTile.element.classList.remove('tile-new'), { once: true });
        }
    }

    // --- 점수 업데이트 ---
    function updateScore() {
        const oldScore = parseInt(scoreDisplay.innerText, 10) || 0;
        scoreDisplay.innerText = score;
        if (score > oldScore) {
            const scoreBoardElement = document.getElementById('scoreBoard');
            scoreBoardElement.classList.add('score-pop-animation');
            scoreBoardElement.addEventListener('animationend', () => scoreBoardElement.classList.remove('score-pop-animation'), { once: true });
        }
        if (score > bestScore) {
            bestScore = score;
            bestScoreDisplay.innerText = bestScore;
            localStorage.setItem('bestScore', bestScore);
            const bestScoreBoardElement = document.getElementById('bestscoreBoard');
            bestScoreBoardElement.classList.add('score-pop-animation');
            bestScoreBoardElement.addEventListener('animationend', () => bestScoreBoardElement.classList.remove('score-pop-animation'), { once: true });
        }
    }

    // --- 이동 로직 ---
    function move(direction) {
        document.removeEventListener('keydown', control);
        let moved = false;
        const vector = { up: { row: -1, col: 0 }, down: { row: 1, col: 0 }, left: { row: 0, col: -1 }, right: { row: 0, col: 1 } }[direction];
        tiles.forEach(t => t.merged = false);
        const sortedTiles = tiles.sort((a, b) => {
            if (direction === 'up') return a.row - b.row;
            if (direction === 'down') return b.row - a.row;
            if (direction === 'left') return a.col - b.col;
            if (direction === 'right') return b.col - a.col;
        });
        const mergedTiles = [];
        sortedTiles.forEach(tile => {
            let currentPos = { row: tile.row, col: tile.col };
            let nextPos, nextTile;
            do {
                currentPos = nextPos || currentPos;
                nextPos = { row: currentPos.row + vector.row, col: currentPos.col + vector.col };
                nextTile = tiles.find(t => t.row === nextPos.row && t.col === nextPos.col);
            } while (
                nextPos.row >= 0 && nextPos.row < width &&
                nextPos.col >= 0 && nextPos.col < width && !nextTile
            );
            
            if (tile.row !== currentPos.row || tile.col !== currentPos.col) moved = true;
            
            if (nextTile && nextTile.value === tile.value && !nextTile.merged) {
                nextTile.merged = true;
                tile.row = nextTile.row;
                tile.col = nextTile.col;
                mergedTiles.push({ from: tile, to: nextTile });
                moved = true;
            } else {
                tile.row = currentPos.row;
                tile.col = currentPos.col;
            }
        });
        tiles.forEach(tile => updateTileElement(tile));
        setTimeout(() => {
            mergedTiles.forEach(({ from, to }) => {
                to.value *= 2;
                score += to.value;

                updateTileElement(to);
                to.element.classList.add('tile-merged');
                to.element.addEventListener('animationend', () => to.element.classList.remove('tile-merged'), { once: true });
                from.element.remove();
            });
            tiles = tiles.filter(t => !mergedTiles.some(m => m.from.id === t.id));
            updateScore();
            updateSecondRowText();
            if (moved) generateNewTile();
            saveState();
            checkForGameOver();
            document.addEventListener('keydown', control);
        }, 80);
    }

    // --- 게임오버 확인 ---
    function checkForGameOver() {
        if (tiles.length < 16) return false;
        for (let r = 0; r < width; r++) {
            for (let c = 0; c < width; c++) {
                const tile = tiles.find(t => t.row === r && t.col === c);
                if (!tile) continue;
                const right = tiles.find(t => t.row === r && t.col === c + 1);
                const down = tiles.find(t => t.row === r + 1 && t.col === c);
                if ((right && right.value === tile.value) || (down && down.value === tile.value)) return false;
            }
        }
        console.log("게임 오버!");
        document.removeEventListener('keydown', control);
        return true;
    }

    // --- 이벤트 리스너 ---
    function control(e) {
        if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            move(e.key.replace('Arrow', '').toLowerCase());
        } else if (['w', 'a', 's', 'd'].includes(e.key)) {
            move({ w: 'up', a: 'left', s: 'down', d: 'right' }[e.key]);
        }
    }

    // 스와이프 컨트롤
    let touchStartX = 0, touchStartY = 0;
    boardDisplay.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    boardDisplay.addEventListener('touchend', (e) => {
        const touchEndX = e.changedTouches[0].screenX, touchEndY = e.changedTouches[0].screenY;
        const deltaX = touchEndX - touchStartX, deltaY = touchEndY - touchStartY;
        if (Math.abs(deltaX) < 50 && Math.abs(deltaY) < 50) return;
        if (Math.abs(deltaX) > Math.abs(deltaY)) move(deltaX > 0 ? 'right' : 'left');
        else move(deltaY > 0 ? 'down' : 'up');
    });

    newGameBtn.addEventListener('click', () => {
        localStorage.removeItem('gameState');
        createBoard();
    });

    // --- 창 크기 조절 최적화 ---
    let resizeTimer;

    function recalculateAllTilePositions() {
        // Update numbered tiles
        tiles.forEach(updateTileElement);
        
        // Update background tiles
        const backgroundTiles = document.querySelectorAll('.tile-background');
        backgroundTiles.forEach((bgTile, i) => {
            const row = Math.floor(i / width), col = i % width;
            const { top, left } = getPosition(row, col);
            bgTile.style.top = `${top}rem`;
            bgTile.style.left = `${left}rem`;
        });
    }

    window.addEventListener('resize', () => {
        document.body.classList.add('is-resizing');
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            recalculateAllTilePositions();
            document.body.classList.remove('is-resizing');
        }, 150);
    });

    function updateSecondRowText() {
        const maxTile = tiles.reduce((max, tile) => Math.max(max, tile.value), 0);
        if (maxTile >= 8192) {
            secondRowText.innerText = "믿을 수 없어요! 당신은 신?";
        } else if (maxTile >= 4096) {
            secondRowText.innerText = "와, 4096! 대단해요!";
        } else if (maxTile >= 2048) {
            secondRowText.innerText = "2048! 축하합니다!";
        } else {
            secondRowText.innerText = "2048까지 도전하세요!";
        }
    }

    // --- 비밀 커맨드 ---
    let keySequence = [];
    const cheatCode = ['Enter', '0', '6', '2', '1', 'Enter'];

    function doubleAllTiles() {
        tiles.forEach(tile => {
            tile.value *= 2;
            if (tile.value >= 2048 && !hasWon) {
                hasWon = true;
            }
            updateTileElement(tile);
        });
        updateSecondRowText(); // 새로운 함수 호출
        saveState();
        console.log("Cheat activated! All tiles doubled.");
    }

    document.addEventListener('keydown', (e) => {
        keySequence.push(e.key);
        if (keySequence.length > cheatCode.length) {
            keySequence.shift();
        }
        if (JSON.stringify(keySequence) === JSON.stringify(cheatCode)) {
            doubleAllTiles();
            keySequence = []; 
        }
    });

    // --- 게임 시작 ---
    createBackgroundTiles();
    const savedTheme = localStorage.getItem('theme') || 'default';
    setTheme(savedTheme);
    if (!loadState()) {
        createBoard();
    }
});