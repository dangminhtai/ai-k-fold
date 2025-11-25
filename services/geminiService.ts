import { GoogleGenAI } from "@google/genai";
import { FoldResult } from "../types";

// Hàm lấy API Key an toàn, tránh crash nếu process không tồn tại trên browser
const getApiKey = () => {
  try {
    if (typeof process !== 'undefined' && process.env) {
      return process.env.API_KEY || '';
    }
  } catch (e) {
    console.warn("Môi trường không hỗ trợ process.env");
  }
  return '';
};

const GEMINI_API_KEY = getApiKey();

export const analyzeResults = async (results: FoldResult[], k: number): Promise<string> => {
  if (!GEMINI_API_KEY) {
    return "Chưa cấu hình API Key. Vui lòng thêm biến môi trường API_KEY trong cài đặt Vercel.";
  }

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  const avgAccuracy = (results.reduce((acc, curr) => acc + curr.accuracy, 0) / results.length).toFixed(2);
  const avgTrainAcc = (results.reduce((acc, curr) => acc + curr.trainAccuracy, 0) / results.length).toFixed(2);
  
  const prompt = `
    Bạn là một huấn luyện viên AI trong trò chơi "K-Fold: Kẻ Vạch Phân Chia". Người chơi vừa hoàn thành ${k} vòng chơi (folds).
    
    Dữ liệu thành tích:
    ${results.map(r => `- Màn ${r.foldIndex + 1}: Test ${(r.accuracy * 100).toFixed(1)}% (Train: ${(r.trainAccuracy * 100).toFixed(1)}%)`).join('\n')}
    
    Trung bình Test: ${(parseFloat(avgAccuracy) * 100).toFixed(1)}%
    Trung bình Train: ${(parseFloat(avgTrainAcc) * 100).toFixed(1)}%
    
    Hãy nhận xét ngắn gọn (dưới 150 từ) về kỹ năng của người chơi:
    1. "Phong độ" của họ có ổn định không? (Variance giữa các fold).
    2. Họ có bị "Overfitting" không? (Điểm Train cao nhưng Test thấp).
    3. Đưa ra một lời khuyên hài hước hoặc một lời khen ngợi đậm chất game thủ.
    
    Sử dụng tiếng Việt, giọng văn sôi nổi, hài hước như bình luận viên game.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "AI đang bận đi farm quái, thử lại sau nhé!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Mất kết nối với máy chủ AI. Vui lòng kiểm tra lại mạng hoặc API Key.";
  }
};