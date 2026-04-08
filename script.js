class SlidingPuzzle {
    constructor() {
        this.tiles = [];
        this.emptyIndex = 15;
        this.gameBoard = document.getElementById('gameBoard');
        this.resetBtn = document.getElementById('resetBtn');
        this.statusText = document.getElementById('status');
        this.timerDisplay = document.getElementById('timer');
        this.celebration = document.getElementById('celebration');
        this.completionTime = document.getElementById('completionTime');
        this.leaderboardEl = document.getElementById('leaderboard');
        this.nameDialogOverlay = document.getElementById('nameDialogOverlay');
        this.playerNameInput = document.getElementById('playerNameInput');
        this.dialogClose = document.getElementById('dialogClose');
        this.cancelBtn = document.getElementById('cancelBtn');
        this.submitBtn = document.getElementById('submitBtn');
        
        this.startTime = 0;
        this.timerInterval = null;
        this.gameActive = false;
        this.gameStarted = false;
        this.scores = this.loadScores();
        
        this.resetBtn.addEventListener('click', () => this.startNewGame());
        this.gameBoard.addEventListener('click', (e) => this.handleTileClick(e));
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        this.celebration.addEventListener('click', (e) => this.closeCelebration(e));
        this.nameDialogOverlay.addEventListener('click', (e) => this.closeDialog(e));
        this.dialogClose.addEventListener('click', () => this.closeDialog());
        this.cancelBtn.addEventListener('click', () => this.closeDialog());
        this.submitBtn.addEventListener('click', () => this.savePlayerScore());
        this.playerNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.savePlayerScore();
        });
        
        this.renderEmptyBoard();
        this.updateLeaderboard();
    }

    renderEmptyBoard() {
        this.gameBoard.innerHTML = '';
        for (let i = 0; i < 16; i++) {
            const tileElement = document.createElement('div');
            tileElement.className = 'tile empty';
            this.gameBoard.appendChild(tileElement);
        }
    }

    startNewGame() {
        this.gameStarted = true;
        this.tiles = Array.from({ length: 16 }, (_, i) => i);
        this.shuffle();
        this.render();
        this.clearStatus();
        this.startTimer();
        this.gameActive = true;
    }

    startTimer() {
        this.startTime = Date.now();
        this.updateTimerDisplay();
        
        if (this.timerInterval) clearInterval(this.timerInterval);
        
        this.timerInterval = setInterval(() => {
            this.updateTimerDisplay();
        }, 100);
    }

    updateTimerDisplay() {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        this.timerDisplay.textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    getElapsedTime() {
        return Math.floor((Date.now() - this.startTime) / 1000);
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    shuffle() {
        // Fisher-Yates shuffle algorithm to properly randomize tiles
        for (let i = this.tiles.length - 1; i > 0; i--) {
            const randomIndex = Math.floor(Math.random() * (i + 1));
            [this.tiles[i], this.tiles[randomIndex]] = [this.tiles[randomIndex], this.tiles[i]];
        }
        
        // Find and update empty index
        this.emptyIndex = this.tiles.indexOf(0);
        
        // Ensure puzzle is solvable by checking inversion count
        while (!this.isSolvable()) {
            for (let i = this.tiles.length - 1; i > 0; i--) {
                const randomIndex = Math.floor(Math.random() * (i + 1));
                [this.tiles[i], this.tiles[randomIndex]] = [this.tiles[randomIndex], this.tiles[i]];
            }
            this.emptyIndex = this.tiles.indexOf(0);
        }
    }

    isSolvable() {
        let inversions = 0;
        const flatTiles = this.tiles.filter(t => t !== 0);
        
        for (let i = 0; i < flatTiles.length; i++) {
            for (let j = i + 1; j < flatTiles.length; j++) {
                if (flatTiles[i] > flatTiles[j]) {
                    inversions++;
                }
            }
        }
        
        const emptyRow = Math.floor(this.emptyIndex / 4);
        const emptyRowFromBottom = 3 - emptyRow;
        
        return (inversions % 2) === (emptyRowFromBottom % 2);
    }

    getNeighbors(index) {
        const neighbors = [];
        const row = Math.floor(index / 4);
        const col = index % 4;

        if (row > 0) neighbors.push(index - 4);
        if (row < 3) neighbors.push(index + 4);
        if (col > 0) neighbors.push(index - 1);
        if (col < 3) neighbors.push(index + 1);

        return neighbors;
    }

    swapTiles(index1, index2) {
        [this.tiles[index1], this.tiles[index2]] = [this.tiles[index2], this.tiles[index1]];
        
        if (this.tiles[index1] === 0) {
            this.emptyIndex = index1;
        } else if (this.tiles[index2] === 0) {
            this.emptyIndex = index2;
        }
    }

    handleTileClick(e) {
        if (!this.gameActive) return;
        
        const tile = e.target.closest('.tile');
        if (!tile) return;

        const tileIndex = Array.from(this.gameBoard.children).indexOf(tile);
        if (tileIndex === -1) return;

        const neighbors = this.getNeighbors(this.emptyIndex);
        if (neighbors.includes(tileIndex)) {
            this.swapTiles(this.emptyIndex, tileIndex);
            this.render();
            
            if (this.isSolved()) {
                this.onGameComplete();
            }
        }
    }

    handleKeyPress(e) {
        if (!this.gameActive) return;
        
        const emptyRow = Math.floor(this.emptyIndex / 4);
        const emptyCol = this.emptyIndex % 4;
        let tileIndex = -1;

        switch (e.key) {
            case 'ArrowUp':
                if (emptyRow < 3) {
                    tileIndex = this.emptyIndex + 4;
                }
                break;
            case 'ArrowDown':
                if (emptyRow > 0) {
                    tileIndex = this.emptyIndex - 4;
                }
                break;
            case 'ArrowLeft':
                if (emptyCol < 3) {
                    tileIndex = this.emptyIndex + 1;
                }
                break;
            case 'ArrowRight':
                if (emptyCol > 0) {
                    tileIndex = this.emptyIndex - 1;
                }
                break;
            default:
                return;
        }

        if (tileIndex !== -1) {
            e.preventDefault();
            this.swapTiles(this.emptyIndex, tileIndex);
            this.render();
            
            if (this.isSolved()) {
                this.onGameComplete();
            }
        }
    }

    isSolved() {
        for (let i = 0; i < 15; i++) {
            if (this.tiles[i] !== i + 1) {
                return false;
            }
        }
        return this.tiles[15] === 0;
    }

    render() {
        this.gameBoard.innerHTML = '';
        
        this.tiles.forEach((tile) => {
            const tileElement = document.createElement('div');
            tileElement.className = 'tile';
            
            if (tile === 0) {
                tileElement.classList.add('empty');
            } else {
                tileElement.textContent = tile;
            }
            
            this.gameBoard.appendChild(tileElement);
        });
    }

    onGameComplete() {
        this.gameActive = false;
        clearInterval(this.timerInterval);
        
        // Render tiles with disabled appearance
        this.gameBoard.innerHTML = '';
        this.tiles.forEach((tile) => {
            const tileElement = document.createElement('div');
            tileElement.className = 'tile disabled';
            
            if (tile === 0) {
                tileElement.classList.add('empty');
            } else {
                tileElement.textContent = tile;
            }
            
            this.gameBoard.appendChild(tileElement);
        });
        
        const elapsedTime = this.getElapsedTime();
        this.showCelebration(elapsedTime);
    }

    showCelebration(time) {
        const timeStr = this.formatTime(time);
        this.completionTime.textContent = `Time: ${timeStr}`;
        
        // Create fireworks particles
        this.createFireworks();
        
        this.celebration.classList.add('active');
        
        // Show name dialog after a delay
        setTimeout(() => {
            this.showNameDialog(time);
        }, 2000);
    }

    createFireworks() {
        const fireworksContainer = document.querySelector('.fireworks');
        fireworksContainer.innerHTML = '';
        
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            
            const angle = (Math.random() * 360) * (Math.PI / 180);
            const velocity = 10 + Math.random() * 20;
            const tx = Math.cos(angle) * velocity * 50;
            const ty = Math.sin(angle) * velocity * 50;
            
            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);
            particle.style.left = '50%';
            particle.style.top = '50%';
            
            fireworksContainer.appendChild(particle);
        }
    }

    showNameDialog(time) {
        this.completionTime._time = time; // Store time for later use
        this.playerNameInput.value = '';
        this.playerNameInput.focus();
        this.nameDialogOverlay.classList.add('active');
    }

    closeDialog(e) {
        // If clicked on overlay background (not dialog content)
        if (e && e.target === this.nameDialogOverlay) {
            this.nameDialogOverlay.classList.remove('active');
            this.closeCelebration();
        } else if (!e) {
            // Clicked close button or cancel
            this.nameDialogOverlay.classList.remove('active');
            this.closeCelebration();
        }
    }

    savePlayerScore() {
        const playerName = this.playerNameInput.value.trim();
        
        if (playerName === '') {
            alert('Please enter a name');
            return;
        }
        
        const time = this.completionTime._time;
        const newScore = { name: playerName, time, date: new Date().toLocaleDateString() };
        this.scores.push(newScore);
        this.scores.sort((a, b) => a.time - b.time);
        this.scores = this.scores.slice(0, 10); // Keep only top 10
        
        localStorage.setItem('slidingPuzzleScores', JSON.stringify(this.scores));
        this.updateLeaderboard();
        
        this.closeDialog();
    }

    closeCelebration(e) {
        // Allow closing by clicking outside the completion message
        if (e && e.target !== this.celebration) return;
        
        this.celebration.classList.remove('active');
    }

    loadScores() {
        const stored = localStorage.getItem('slidingPuzzleScores');
        return stored ? JSON.parse(stored) : [];
    }

    updateLeaderboard() {
        if (this.scores.length === 0) {
            this.leaderboardEl.innerHTML = '<p class="empty-board">No scores yet</p>';
            return;
        }
        
        this.leaderboardEl.innerHTML = '';
        
        this.scores.forEach((score, index) => {
            const rank = index + 1;
            const item = document.createElement('div');
            item.className = `leaderboard-item rank-${rank}`;
            
            let medal = '';
            if (rank === 1) medal = '🥇';
            else if (rank === 2) medal = '🥈';
            else if (rank === 3) medal = '🥉';
            
            item.innerHTML = `
                <span class="rank-number">${medal || '#' + rank}</span>
                <span class="leaderboard-name">${this.escapeHtml(score.name)}</span>
                <span class="leaderboard-time">${this.formatTime(score.time)}</span>
            `;
            
            this.leaderboardEl.appendChild(item);
        });
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    clearStatus() {
        this.statusText.textContent = '';
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SlidingPuzzle();
});
