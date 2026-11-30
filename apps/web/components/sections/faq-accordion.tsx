"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { Faq } from "@/types/faq";

interface FaqAccordionProps {
  faqs: Faq[];
}

export default function FaqAccordion({ faqs }: FaqAccordionProps) {
  return (
    <Accordion type="single" collapsible className="w-full border-t border-gray-200">
      {faqs.map((faq) => (
        <AccordionItem
          key={faq.id}
          value={faq.id}
          className="border-b border-gray-200"
        >
          <AccordionTrigger className="py-5 text-left text-[15px] font-medium text-gray-900 hover:text-gray-600 hover:no-underline">
            {faq.question}
          </AccordionTrigger>
          <AccordionContent className="pb-6 text-sm leading-relaxed text-gray-600">
            {faq.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
