import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface Props {
  text: string;
  color: string;
  muted: string;
}

function stripInlineMarkdown(line: string): string {
  return line
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}

function renderInline(
  line: string,
  baseStyle: object,
  boldStyle: object,
  keyPrefix: string,
): React.ReactNode {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  if (parts.length === 1) {
    return (
      <Text key={keyPrefix} style={baseStyle}>
        {stripInlineMarkdown(line)}
      </Text>
    );
  }
  return (
    <Text key={keyPrefix} style={baseStyle}>
      {parts.map((part, i) => {
        const bold = part.match(/^\*\*(.+)\*\*$/);
        if (bold) {
          return (
            <Text key={`${keyPrefix}-${i}`} style={boldStyle}>
              {bold[1]}
            </Text>
          );
        }
        return stripInlineMarkdown(part);
      })}
    </Text>
  );
}

/**
 * Renders Claude-style markdown (headers, bullets, bold) as native text.
 */
export default function FormattedAnalysis({ text, color, muted }: Props) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const bodyStyle = [styles.body, { color }];
  const boldStyle = [styles.bold, { color }];
  const titleStyle = [styles.sectionTitle, { color }];
  const bulletStyle = [styles.bulletText, { color }];

  return (
    <View style={styles.wrap}>
      {lines.map((raw, index) => {
        const line = raw.trimEnd();
        const trimmed = line.trim();

        if (!trimmed) {
          return <View key={`sp-${index}`} style={styles.spacer} />;
        }

        if (/^[-*_]{3,}$/.test(trimmed)) {
          return <View key={`hr-${index}`} style={[styles.rule, { backgroundColor: muted }]} />;
        }

        const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (heading) {
          const title = stripInlineMarkdown(heading[2]);
          return (
            <Text key={`h-${index}`} style={titleStyle}>
              {title}
            </Text>
          );
        }

        const numbered = trimmed.match(/^\d+\.\s+(.+)$/);
        if (numbered) {
          const num = trimmed.match(/^(\d+)\./)?.[1] ?? '•';
          return (
            <View key={`n-${index}`} style={styles.bulletRow}>
              <Text style={[styles.bulletMark, { color: muted }]}>{num}.</Text>
              <View style={styles.bulletContent}>
                {renderInline(numbered[1], bodyStyle, boldStyle, `n-${index}`)}
              </View>
            </View>
          );
        }

        const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bullet) {
          return (
            <View key={`b-${index}`} style={styles.bulletRow}>
              <Text style={[styles.bulletMark, { color: muted }]}>•</Text>
              <View style={styles.bulletContent}>
                {renderInline(bullet[1], bodyStyle, boldStyle, `b-${index}`)}
              </View>
            </View>
          );
        }

        return (
          <View key={`p-${index}`}>
            {renderInline(trimmed, bodyStyle, boldStyle, `p-${index}`)}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  spacer: { height: 6 },
  rule: { height: 1, opacity: 0.35, marginVertical: 4 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 2,
  },
  body: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
  },
  bold: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 20,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingLeft: 2,
  },
  bulletMark: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 20,
    minWidth: 14,
  },
  bulletContent: {
    flex: 1,
  },
  bulletText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
  },
});
