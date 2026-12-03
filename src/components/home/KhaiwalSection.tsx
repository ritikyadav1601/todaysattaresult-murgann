import { FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import type { KhaiwalConfig } from "@/lib/cms-types";

// Homepage khaiwal card — all content comes from Admin → Khaiwal Chart.

export function KhaiwalSection({ data }: { data: KhaiwalConfig }) {
  if (!data.enabled) return null;

  const phone = data.phone.replace(/[^0-9]/g, "");
  const wa = (data.whatsappNumber || data.phone).replace(/[^0-9]/g, "");
  const waLink = `https://wa.me/${wa}${data.whatsappMessage ? `?text=${encodeURIComponent(data.whatsappMessage)}` : ""}`;

  return (
    <section id="khaiwal">
      <div className="flex items-center gap-2.5 md:gap-3 mb-3">
        <div className="p-2 rounded-lg bg-[#d97706] text-white shrink-0">
          <FiPhone size={18} />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl md:text-lg font-extrabold text-[#1a1a2e]">{data.sectionTitle}</h2>
          {data.sectionSubtitle && <p className="text-[14px] md:text-xs text-gray-400">{data.sectionSubtitle}</p>}
        </div>
      </div>

      <div className="rounded-2xl border-2 border-dashed border-[#e63946] bg-gradient-to-b from-[#FFD93B] via-[#FCE684] to-[#FEF9E7] px-4 md:px-10 py-6 md:py-9 text-center shadow-lg">
        {data.badgeText && (
          <p className="text-[#1a1a2e] font-extrabold text-base md:text-2xl tracking-tight">
            &#11088; {data.badgeText} &#11088;
          </p>
        )}
        <p className="text-[#1a1a2e] font-extrabold text-3xl md:text-5xl mt-1.5 md:mt-2 tracking-tight">{data.name}</p>

        {data.schedule.length > 0 && (
          <div className="max-w-xl mx-auto mt-5 md:mt-7 bg-[#FFFBEA] rounded-2xl border border-[#EBD98A] shadow-sm px-4 md:px-7 py-3 md:py-4 text-left">
            {data.schedule.map((game, i) => (
              <div
                key={`${game.name}-${i}`}
                className={`flex items-center gap-2 py-2.5 md:py-3 ${
                  i !== data.schedule.length - 1 ? "border-b border-dashed border-[#E0CF8A]" : ""
                }`}
              >
                <span className="text-lg md:text-xl">&#9200;</span>
                <span className="text-[#1a1a2e] font-bold text-base md:text-xl">{game.name}</span>
                <span className="flex-1" />
                <span className="text-[#1a1a2e] font-extrabold text-base md:text-xl tracking-wide">{game.time}</span>
              </div>
            ))}
          </div>
        )}

        {data.rates.length > 0 && (
          <div className="max-w-md mx-auto mt-6 md:mt-8 grid grid-cols-2 gap-3 md:gap-4">
            {data.rates.map((r, i) => (
              <div key={i} className="bg-white rounded-xl border-2 border-[#E0B43A] px-4 py-3 shadow-sm">
                <p className="text-gray-500 font-bold text-[11px] md:text-xs uppercase tracking-widest">{r.label}</p>
                <p className="text-[#1e40af] font-extrabold text-2xl md:text-3xl mt-0.5">{r.value}</p>
              </div>
            ))}
          </div>
        )}

        {data.paymentText && (
          <p className="text-[#1a1a2e] font-extrabold text-sm md:text-lg uppercase tracking-wide mt-6 md:mt-8">{data.paymentText}</p>
        )}
        {data.paymentNote && <p className="text-[#e63946] font-bold text-xs md:text-sm mt-1.5">{data.paymentNote}</p>}

        {phone && (
          <a
            href={`tel:+${phone}`}
            className="block text-[#1e40af] font-extrabold text-3xl md:text-5xl tracking-tight underline underline-offset-4 decoration-2 mt-5 md:mt-7 hover:text-[#1d4ed8] transition-colors break-all"
          >
            +{phone}
          </a>
        )}

        <p className="text-[#1a1a2e] font-extrabold text-2xl md:text-3xl mt-5 md:mt-7">
          &#128522;&#128522; {data.name} &#128522;&#128522;
        </p>
        {data.ctaText && <p className="text-[#1a1a2e] font-bold text-sm md:text-lg mt-2">{data.ctaText}</p>}

        {wa && (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-3 bg-[#25D366] hover:bg-[#1fb855] text-white font-extrabold text-lg md:text-xl px-8 py-3.5 rounded-full shadow-lg shadow-green-500/20 transition-all hover:scale-105 hover:shadow-green-400/40 hover:shadow-xl mt-6 md:mt-8"
          >
            <FaWhatsapp className="w-7 h-7 md:w-8 md:h-8" />
            <div className="text-left">
              <div className="text-lg md:text-xl font-extrabold leading-tight">WhatsApp</div>
              <div className="text-xs font-semibold opacity-90">Click To Chat</div>
            </div>
          </a>
        )}
      </div>
    </section>
  );
}
