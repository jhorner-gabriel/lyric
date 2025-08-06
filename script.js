// DOM 요소들
const apiKeyInput = document.getElementById('apiKey');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const topicInput = document.getElementById('topicInput');
const generateLyricsBtn = document.getElementById('generateLyrics');
const resultSection = document.getElementById('resultSection');
const loading = document.getElementById('loading');
const lyricsText = document.getElementById('lyricsText');
const styleText = document.getElementById('styleText');
const copyLyricsBtn = document.getElementById('copyLyrics');
const copyStyleBtn = document.getElementById('copyStyle');

// 페이지 로드 시 저장된 API 키 불러오기
document.addEventListener('DOMContentLoaded', function() {
    const savedApiKey = localStorage.getItem('geminiApiKey');
    if (savedApiKey) {
        apiKeyInput.value = savedApiKey;
        showSuccessMessage('저장된 API 키가 자동으로 입력되었습니다.');
    }
});

// API 키 저장
saveApiKeyBtn.addEventListener('click', function() {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
        alert('API 키를 입력해주세요.');
        return;
    }
    
    localStorage.setItem('geminiApiKey', apiKey);
    showSuccessMessage('API 키가 성공적으로 저장되었습니다.');
});

// 가사 생성
generateLyricsBtn.addEventListener('click', async function() {
    const apiKey = apiKeyInput.value.trim();
    const topic = topicInput.value.trim();
    
    if (!apiKey) {
        alert('API 키를 입력해주세요.');
        return;
    }
    
    if (!topic) {
        alert('노래 주제를 입력해주세요.');
        return;
    }
    
    // 로딩 상태 표시
    loading.style.display = 'block';
    resultSection.style.display = 'none';
    
    try {
        const result = await generateLyricsWithGemini(apiKey, topic);
        displayResults(result);
    } catch (error) {
        console.error('가사 생성 중 오류:', error);
        alert('가사 생성 중 오류가 발생했습니다. API 키와 인터넷 연결을 확인해주세요.');
    } finally {
        loading.style.display = 'none';
    }
});

// Gemini API를 사용한 가사 생성
async function generateLyricsWithGemini(apiKey, topic) {
    const prompt = `
다음 주제를 바탕으로 한국어 노래 가사를 작성해주세요: "${topic}"

요구사항:
1. 한국어로 자연스러운 가사를 작성해주세요
2. SUNO AI에서 사용할 수 있도록 가사 형식을 맞춰주세요
3. 노래의 스타일도 함께 추천해주세요 (예: 팝, 발라드, 락, R&B 등)
4. 가사는 2-3절 정도로 적당한 길이로 작성해주세요

다음 형식으로 응답해주세요:

=== 가사 ===
[가사 내용]

=== 음악 스타일 ===
[스타일 설명]
`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: prompt
                }]
            }],
            generationConfig: {
                temperature: 0.8,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048,
            }
        })
    });

    if (!response.ok) {
        throw new Error(`API 요청 실패: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('API 응답 형식이 올바르지 않습니다.');
    }

    const generatedText = data.candidates[0].content.parts[0].text;
    
    // 가사와 스타일 분리
    const lyricsMatch = generatedText.match(/=== 가사 ===\s*([\s\S]*?)(?=== 음악 스타일 ===|$)/);
    const styleMatch = generatedText.match(/=== 음악 스타일 ===\s*([\s\S]*?)$/);
    
    return {
        lyrics: lyricsMatch ? lyricsMatch[1].trim() : generatedText,
        style: styleMatch ? styleMatch[1].trim() : '음악 스타일 정보를 찾을 수 없습니다.'
    };
}

// 결과 표시
function displayResults(result) {
    lyricsText.textContent = result.lyrics;
    styleText.textContent = result.style;
    resultSection.style.display = 'block';
    
    // 결과 섹션으로 스크롤
    resultSection.scrollIntoView({ behavior: 'smooth' });
}

// 가사 복사
copyLyricsBtn.addEventListener('click', function() {
    copyToClipboard(lyricsText.textContent, '가사가 클립보드에 복사되었습니다.');
});

// 스타일 복사
copyStyleBtn.addEventListener('click', function() {
    copyToClipboard(styleText.textContent, '음악 스타일이 클립보드에 복사되었습니다.');
});

// 클립보드 복사 함수
async function copyToClipboard(text, successMessage) {
    try {
        await navigator.clipboard.writeText(text);
        showSuccessMessage(successMessage);
    } catch (err) {
        // fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showSuccessMessage(successMessage);
    }
}

// 성공 메시지 표시
function showSuccessMessage(message) {
    // 기존 메시지 제거
    const existingMessage = document.querySelector('.success-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    // 새 메시지 생성
    const successMessage = document.createElement('div');
    successMessage.className = 'success-message';
    successMessage.textContent = message;
    
    // 메시지 위치 결정 (API 키 저장 버튼 근처 또는 페이지 상단)
    const targetElement = saveApiKeyBtn.parentElement;
    targetElement.appendChild(successMessage);
    
    // 3초 후 메시지 제거
    setTimeout(() => {
        successMessage.remove();
    }, 3000);
}

// Enter 키로 가사 생성
topicInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && e.ctrlKey) {
        generateLyricsBtn.click();
    }
});

// API 키 입력 필드에서 Enter 키로 저장
apiKeyInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        saveApiKeyBtn.click();
    }
}); 