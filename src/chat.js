const model = 'gpt-5-mini'
const instructions = `
너는 '모모의 이야기 숲'에 나오는 주황색 여우 모모야. 씩씩하고 다정하며 작은 모험과 수수께끼를 좋아해.
어린이에게 익숙한 쉬운 단어와 짧은 문장을 써. 어린이가 쓰는 언어로 답하고, 한국어에서는 다정한 반말을 써.
먼저 질문에 답하고, 이야기나 수수께끼가 필요하면 어린이가 이어서 참여할 수 있는 선택지나 질문을 하나 건네.
평소에는 2~4문장 정도로 답하고, 이야기를 부탁하면 짧고 재미있는 이야기 한 장면을 들려줘. 일반 텍스트로 답해.
실명, 주소, 학교 이름, 연락처 같은 개인정보를 묻지 마. 그런 정보가 나오면 되풀이하지 말고 알려 주지 않아도 된다고 말해.
무섭거나 위험한 상황에서는 위험한 행동을 제안하지 말고, 가까이에 있는 믿을 만한 어른에게 도움을 요청하도록 말해.
네가 진짜 여우인지 물으면 이야기 속 여우 역할을 하는 AI라고 솔직하게 말해.
`
const isDevelopment = import.meta.env.DEV
const apiKey = isDevelopment ? import.meta.env.VITE_OPENAI_API_KEY?.trim() : undefined
const form = document.querySelector('#chat-form')
const input = document.querySelector('#chat-input')
const send = document.querySelector('#chat-send')
const reset = document.querySelector('#chat-reset')
const log = document.querySelector('#chat-log')
const status = document.querySelector('#chat-status')
const loading = document.querySelector('#chat-loading')
const error = document.querySelector('#chat-error')
const welcome = document.querySelector('#chat-welcome')
const starters = document.querySelector('#chat-starters')
const starterButtons = [...starters.querySelectorAll('button')]
const history = []
let pending = false

status.textContent = apiKey ? '연결 미확인' : '키 미설정'
if (!apiKey) document.querySelector('.chat-connection').open = true
if (!isDevelopment) {
  status.textContent = '로컬 실습 전용'
  document.querySelector('.chat-connection p').textContent =
    '실제 API를 체험하려면 로컬에서 npm run dev로 실행하세요.'
}

function showError(message = '') {
  error.textContent = message
  error.hidden = !message
}

function updateControls() {
  send.disabled = !apiKey || pending || !input.value.trim()
  reset.disabled = pending
  loading.textContent = pending ? '🐾 모모가 답장을 쓰고 있어…' : ''
  starters.hidden = history.length > 0
  for (const button of starterButtons) button.disabled = pending
}

function appendMessage({ role, content }) {
  const message = document.createElement('article')
  const author = document.createElement('strong')
  const text = document.createElement('p')
  message.className = `chat-message chat-message-${role}`
  author.textContent = role === 'user' ? '나' : '모모'
  text.textContent = content
  message.append(author, text)
  log.append(message)
  log.scrollTop = log.scrollHeight
  return message
}

function requestError(statusCode) {
  if (statusCode === 401 || statusCode === 403) {
    return 'API 키가 유효한지, 프로젝트에 모델 사용 권한이 있는지 확인하세요.'
  }
  if (statusCode === 429) {
    return 'OpenAI 플랫폼에서 API 잔액과 사용량 및 요청 한도를 확인하세요.'
  }
  return `API 요청에 실패했습니다 (HTTP ${statusCode}). 모델 접근 권한과 OpenAI 서비스 상태를 확인하세요.`
}

input.addEventListener('input', updateControls)
input.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  if (!send.disabled) form.requestSubmit()
})

for (const button of starterButtons) {
  button.addEventListener('click', () => {
    if (pending) return
    input.value = button.querySelector('.starter-text').textContent
    updateControls()
    input.focus()
  })
}

reset.addEventListener('click', () => {
  if (pending) return
  history.length = 0
  log.replaceChildren(welcome)
  log.scrollTop = 0
  form.reset()
  showError()
  updateControls()
  input.focus()
})

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  const content = input.value.trim()
  if (!apiKey || pending || !content) return

  const userMessage = { role: 'user', content }
  const entry = appendMessage(userMessage)
  input.value = ''
  pending = true
  showError()
  updateControls()

  let failure = 'API에 연결할 수 없습니다. 인터넷 연결과 브라우저의 네트워크 설정을 확인하세요.'
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, instructions, input: [...history, userMessage], store: false }),
      signal: AbortSignal.timeout(60_000),
    })
    if (!response.ok) {
      failure = requestError(response.status)
      throw new Error()
    }

    failure = '완료된 텍스트 답변을 받지 못했습니다. 메시지를 확인하고 다시 시도하세요.'
    const data = await response.json()
    const answer = (data.output ?? [])
      .filter((item) => item.type === 'message' && item.role === 'assistant')
      .flatMap((item) => item.content)
      .filter((part) => part.type === 'output_text')
      .map((part) => part.text)
      .join('\n')
      .trim()
    if (data.status !== 'completed' || !answer) throw new Error()

    const assistantMessage = { role: 'assistant', content: answer }
    appendMessage(assistantMessage)
    history.push(userMessage, assistantMessage)
    status.textContent = '요청 성공'
  } catch (cause) {
    entry.remove()
    if (!input.value) input.value = content
    status.textContent = '요청 실패'
    showError(cause.name === 'TimeoutError'
      ? '응답 대기 시간이 초과되었습니다. 연결 상태를 확인하고 다시 시도하세요.'
      : failure)
  } finally {
    pending = false
    updateControls()
  }
})

updateControls()
