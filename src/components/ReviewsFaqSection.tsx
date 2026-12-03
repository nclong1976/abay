import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { ASSETS, CUSTOMER_REVIEWS, DEFAULT_HOTLINE, FAQ_ITEMS } from '../data/abayData';
import { CustomerReview, Language } from '../types/flight';

interface ReviewsFaqSectionProps {
  lang: Language;
  hotline?: string;
}

export const ReviewsFaqSection: React.FC<ReviewsFaqSectionProps> = ({
  lang,
  hotline = DEFAULT_HOTLINE,
}) => {
  const isVi = lang === 'vi';
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [faqQuery, setFaqQuery] = useState('');
  const [showAllFaqs, setShowAllFaqs] = useState(false);

  const [reviews, setReviews] = useState<CustomerReview[]>(CUSTOMER_REVIEWS);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newComment, setNewComment] = useState('');

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    const list = q
      ? FAQ_ITEMS.filter(
          (item) =>
            item.question.toLowerCase().includes(q) ||
            item.answerParagraphs.some((p) => p.toLowerCase().includes(q))
        )
      : FAQ_ITEMS;
    return showAllFaqs || q ? list : list.slice(0, 8);
  }, [faqQuery, showAllFaqs]);

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newComment.trim()) return;
    const maskedPhone = newPhone.trim()
      ? newPhone.trim().slice(0, 6) + 'XXXX'
      : '090XXXXXXX';
    setReviews((prev) => [
      {
        id: `custom-${Date.now()}`,
        author: newName.trim(),
        phone: maskedPhone,
        comment: newComment.trim(),
      },
      ...prev,
    ]);
    setNewName('');
    setNewPhone('');
    setNewComment('');
    setShowReviewForm(false);
  };

  return (
    <section
      id="faq-section"
      className="max-w-[1040px] mx-auto px-4 py-6 bg-white border-t border-slate-200"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Left: Khách hàng nói về chúng tôi */}
        <div className="border border-slate-200 rounded-lg p-5 bg-[#fcfdff]">
          <div className="flex items-center justify-between border-b-2 border-[#0c4da2]/20 pb-2.5 mb-4">
            <h3 className="text-lg font-bold text-[#0c4da2]">
              {isVi ? 'Khách hàng nói về chúng tôi' : 'Customer Reviews'}
            </h3>
            <button
              type="button"
              onClick={() => setShowReviewForm((v) => !v)}
              className="text-xs font-semibold text-[#e84e0f] hover:underline cursor-pointer"
            >
              {showReviewForm
                ? isVi
                  ? 'Đóng'
                  : 'Close'
                : isVi
                  ? 'Gửi nhận xét'
                  : 'Write Review'}
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleAddReview}
              className="mb-4 p-3 rounded border border-blue-200 bg-blue-50/50 space-y-2 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Họ và tên *"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  required
                />
                <input
                  type="tel"
                  placeholder="Số điện thoại (sẽ được che 4 số cuối)"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="bg-white border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>
              <textarea
                placeholder="Chia sẻ trải nghiệm đặt vé tại ABAY.vn *"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows={2}
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded bg-[#0c4da2] text-white font-bold cursor-pointer"
                >
                  Đăng nhận xét
                </button>
              </div>
            </form>
          )}

          <ul className="divide-y divide-slate-100">
            {reviews.map((rev) => (
              <li key={rev.id} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                <img
                  src={ASSETS.messagesIcon}
                  alt="Nhận xét"
                  className="w-7 h-7 object-contain shrink-0 mt-0.5"
                />
                <div className="text-xs leading-relaxed text-slate-700">
                  <p>{rev.comment}</p>
                  <div className="mt-1 font-bold text-[#0c4da2]">
                    {rev.author} - {rev.phone}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Câu hỏi thường gặp */}
        <div className="border border-slate-200 rounded-lg p-5 bg-[#fcfdff]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0c4da2]/20 pb-2.5 mb-3">
            <h3 className="text-lg font-bold text-[#0c4da2]">
              {isVi ? 'Câu hỏi thường gặp' : 'Frequently Asked Questions'}
            </h3>
            <span className="text-xs text-slate-500">
              {FAQ_ITEMS.length} {isVi ? 'câu hỏi' : 'topics'}
            </span>
          </div>

          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm câu hỏi (VD: CCCD, trẻ em, hải sản, đổi vé...)'
                  : 'Search FAQ...'
              }
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0c4da2]"
            />
          </div>

          <ul className="divide-y divide-slate-200 border border-slate-200 rounded bg-white">
            {filteredFaqs.length === 0 ? (
              <li className="p-4 text-xs text-center text-slate-500">
                Không tìm thấy câu hỏi phù hợp. Vui lòng gọi {hotline} để được giải đáp trực tiếp.
              </li>
            ) : (
              filteredFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <li key={item.id} className="text-xs">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        isOpen
                          ? 'bg-blue-50/70 text-[#0c4da2] font-bold'
                          : 'hover:bg-slate-50 text-slate-800 font-semibold'
                      }`}
                    >
                      <span className="leading-snug">›› {item.question}</span>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#0c4da2]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 py-3 bg-[#f9fbfd] border-t border-slate-100 text-slate-700 space-y-1.5 leading-relaxed">
                        {item.answerParagraphs.map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>

          {!faqQuery && FAQ_ITEMS.length > 8 && (
            <div className="mt-3 text-right">
              <button
                type="button"
                onClick={() => setShowAllFaqs((v) => !v)}
                className="text-xs font-bold text-[#0c4da2] hover:text-[#e84e0f] hover:underline cursor-pointer"
              >
                {showAllFaqs
                  ? isVi
                    ? 'Thu gọn câu hỏi'
                    : 'Show less'
                  : isVi
                    ? `Xem tất cả ${FAQ_ITEMS.length} câu hỏi ››`
                    : `View all ${FAQ_ITEMS.length} questions ››`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
