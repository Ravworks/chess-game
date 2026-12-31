// Starts the game page. The heading is a placeholder until the board is drawn.
const app = document.querySelector('#app')
if (!app) throw new Error('index.html has no element with id "app"')

const heading = document.createElement('h1')
heading.textContent = 'Chess Game'
app.append(heading)
