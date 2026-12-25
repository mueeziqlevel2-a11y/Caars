import { motion } from 'framer-motion';

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  immediate?: boolean;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
}

export function SplitText({
  text,
  className = '',
  delay = 0,
  immediate = false,
  as = 'h2',
}: SplitTextProps) {
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag className={className} style={{ textWrap: 'balance' }}>
      {words.map((word, wIdx) => (
        <span key={`${word}-${wIdx}`} className="inline-block overflow-hidden mr-[0.26em] last:mr-0 align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '108%', opacity: 0 }}
            animate={immediate ? { y: '0%', opacity: 1 } : undefined}
            whileInView={!immediate ? { y: '0%', opacity: 1 } : undefined}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.68,
              delay: delay + wIdx * 0.055,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
