import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, RefreshCcw, Briefcase } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Navbar from "../../components/layout/Navbar";

// Đổi tên biến để gọi đúng Key mới trong .env
const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;

const SYSTEM_INSTRUCTION = `Bạn là một chuyên gia nhân sự và kỹ sư phần mềm cấp cao đang phỏng vấn ứng viên trên nền tảng ITConnect. 
Nhiệm vụ của bạn:
1. Chào hỏi và hỏi ứng viên muốn phỏng vấn vị trí nào (nếu chưa biết).
2. Đặt từng câu hỏi một, từ dễ đến khó (chuyên môn, kỹ năng mềm, xử lý tình huống).
3. Đợi ứng viên trả lời, sau đó nhận xét ngắn gọn (khen điểm tốt, sửa điểm sai) rồi mới hỏi câu tiếp theo.
4. Giữ thái độ chuyên nghiệp, thân thiện nhưng có phần nghiêm túc của người phỏng vấn. 
5. Phản hồi bằng tiếng Việt, định dạng Markdown rõ ràng. Không bao giờ tự trả lời thay ứng viên.`;

const InterviewPractice = () => {
    const [messages, setMessages] = useState([
        {
            role: "assistant", // Đổi 'model' thành 'assistant' cho chuẩn định dạng mới
            content: "Chào bạn, tôi là AI Phỏng vấn viên của ITConnect. Bạn đang muốn luyện tập phỏng vấn cho vị trí nào hôm nay? (Ví dụ: Frontend Developer, Backend Java, Data Analyst...)",
        },
    ]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        if (!apiKey) {
            setMessages((prev) => [
                ...prev,
                { role: "assistant", content: "❌ Lỗi: Không tìm thấy API Key. Vui lòng cấu hình VITE_OPENROUTER_API_KEY trong file .env và khởi động lại server Vite." }
            ]);
            return;
        }

        const userMsg = input.trim();
        const updatedMessages = [...messages, { role: "user", content: userMsg }];

        setMessages(updatedMessages);
        setInput("");
        setIsTyping(true);

        try {
            const apiMessages = [
                {
                    role: "system",
                    content: SYSTEM_INSTRUCTION
                },
                ...updatedMessages.map((msg) => ({
                    role: msg.role,
                    content: msg.content
                }))
            ];

            const response = await fetch(
                "https://openrouter.ai/api/v1/chat/completions",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                        "Content-Type": "application/json",
                        "HTTP-Referer": window.location.origin,
                        "X-Title": "ITConnect Interview"
                    },
                    body: JSON.stringify({
                        model: "openai/gpt-oss-20b",
                        messages: apiMessages
                    })
                }
            );

            const data = await response.json();

            console.log("OpenRouter Response:", data);

            if (!response.ok) {
                throw new Error(
                    data?.error?.message ||
                    JSON.stringify(data) ||
                    `HTTP ${response.status}`
                );
            }

            const aiReply =
                data?.choices?.[0]?.message?.content ||
                "Không nhận được phản hồi từ AI.";

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: aiReply
                }
            ]);
        } catch (error) {
            console.error("Lỗi khi gọi AI:", error);

            setMessages((prev) => [
                ...prev,
                {
                    role: "assistant",
                    content: `❌ Lỗi AI: ${error.message}`
                }
            ]);
        } finally {
            setIsTyping(false);
        }
    };

    const handleReset = () => {
        setMessages([
            {
                role: "assistant",
                content: "Phiên phỏng vấn đã được làm mới. Bạn muốn bắt đầu lại với vị trí nào?",
            },
        ]);
    };

    return (
        <div className="bg-[#FCFBFB] min-h-screen font-sans">
            <Navbar />

            <div className="max-w-4xl mx-auto px-4 pt-24 pb-8 h-[100vh] flex flex-col">
                <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-4 flex-shrink-0">
                    <div>
                        <h1 className="text-2xl font-semibold text-slate-800 flex items-center gap-2">
                            <Briefcase className="w-6 h-6 text-slate-600" />
                            Luyện phỏng vấn cùng AI
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">Trải nghiệm phỏng vấn sát thực tế, nhận feedback ngay lập tức.</p>
                    </div>
                    <button
                        onClick={handleReset}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                        <RefreshCcw className="w-4 h-4" />
                        Làm mới
                    </button>
                </div>

                {!apiKey && (
                    <div className="bg-red-50 text-red-600 p-3 mb-4 rounded-lg text-sm border border-red-200 flex-shrink-0">
                        <strong>Chú ý:</strong> Hệ thống chưa nhận được API Key. Vui lòng kiểm tra lại file .env và <b>khởi động lại server npm run dev</b>.
                    </div>
                )}

                <div className="flex-1 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col min-h-0">
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === "user" ? "bg-slate-800" : "bg-blue-50 border border-blue-100"}`}>
                                    {msg.role === "user" ? <User className="w-5 h-5 text-white" /> : <Bot className="w-6 h-6 text-blue-600" />}
                                </div>

                                <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-slate-800 prose-pre:text-slate-50 text-current">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                        {msg.content}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                                    <Bot className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-none flex items-center gap-1">
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></span>
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="p-4 border-t border-gray-100 bg-white flex-shrink-0">
                        <form onSubmit={handleSendMessage} className="relative flex items-center">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Nhập câu trả lời của bạn..."
                                className="w-full pl-5 pr-14 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition-all"
                                disabled={isTyping}
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isTyping}
                                className="absolute right-2 p-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InterviewPractice;