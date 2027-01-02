import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { font } from './font';
import { ActivityIndicator, Image, Linking, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import {
  askCommunityAI,
  castPostVote,
  COMMUNITY_TOPICS,
  createPost,
  createReply,
  deletePost,
  deleteReply,
  fetchRepliesOnce,
  fetchUserReportedPostIds,
  fetchUserVotes,
  formatRelativeTime,
  REPORT_REASONS,
  reportPost,
  sanitizeAvatarUrl,
  subscribePosts,
  subscribeReplies,
  TOPIC_MAP,
} from './communityLib';
import { Mascot } from './doodles';
import { formatAuthError, signInWithApple, signInWithEmail, signInWithGoogle, signUpWithEmail } from './firebase';
import { pickImageAsDataUrl } from './imagePicker';
import { FadeIn, Pop } from './motion';
import { shareText } from './share';
import { WithSticker } from './stickers';
import { BText, Box, Button, C, Chip, Glyph, RoughLine, Sketch, Tabs } from './theme';

const MAX_POST_LEN = 500;
const MAX_REPLY_LEN = 300;

function verdictStyle(verdict) {
  const v = (verdict || '').toLowerCase();
  if (v.includes('terdukung') || v.includes('fakta')) return { bg: C.mint, ink: C.leaf, border: `${C.leaf}55` };
  if (v.includes('mitos') || v.includes('kurang tepat') || v.includes('keliru')) return { bg: C.blush, ink: C.berry, border: `${C.berry}55` };
  if (v.includes('konteks')) return { bg: C.sun, ink: C.amberInk, border: `${C.amberInk}44` };
  return { bg: C.lilac, ink: C.violet, border: `${C.violet}44` };
}

const Avatar = React.memo(function Avatar({ name, photoURL, anonymous, sticker, size = 38 }) {
  const safeUrl = anonymous ? '' : sanitizeAvatarUrl(photoURL);
  const initial = anonymous ? '?' : (String(name || '').trim() || 'T').slice(0, 1).toUpperCase();
  const bg = C.muted;
  const fg = anonymous ? C.violet : C.ink;

  return (
    <WithSticker id={anonymous ? undefined : sticker} size={Math.round(size * 0.55)}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          backgroundColor: bg,
          borderWidth: 2,
          borderColor: C.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {safeUrl ? (
          <Image source={{ uri: safeUrl }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <BText title size={Math.round(size * 0.54)} color={fg}>{initial}</BText>
        )}
      </View>
    </WithSticker>
  );
});

const ThreadReplies = React.memo(function ThreadReplies({
  post,
  user,
  authorName,
  mySticker,
  onRequireAuth,
  onToast,
  onRepliesLoaded,
}) {
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [anon, setAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    const unsub = subscribeReplies(
      post.id,
      (list) => {
        setReplies(list);
        setLoading(false);
        onRepliesLoaded?.(post.id, list);
      },
      () => {
        setError('Balasan gagal dimuat. Coba lagi sebentar.');
        setLoading(false);
      },
    );
    return () => unsub();
  }, [post.id, onRepliesLoaded]);

  const handleReplySubmit = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const text = draft.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      await createReply(post.id, {
        authorId: user.uid,
        authorName,
        authorPhoto: user.photoURL || undefined,
        authorSticker: mySticker,
        content: text,
        anonymous: anon,
      });
      setDraft('');
      onToast('Balasan terkirim.');
    } catch {
      onToast('Gagal mengirim balasan. Pastikan akun sudah terverifikasi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReply = async (replyId) => {
    try {
      await deleteReply(post.id, replyId);
      setConfirmDeleteId(null);
      onToast('Balasan dihapus.');
    } catch {
      onToast('Gagal menghapus balasan.');
    }
  };

  return (
    <View style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line, gap: 8 }}>
      {loading && <ActivityIndicator size="small" color={C.violet} />}
      {!!error && <BText variant="footnote" color={C.berry}>{error}</BText>}
      {!loading && !error && replies.length === 0 && (
        <BText variant="footnote" color={C.soft}>Belum ada balasan. Jadi yang pertama menyapa!</BText>
      )}

      {replies.map((reply) => {
        const canDelete = Boolean(user && (user.uid === reply.authorId || user.uid === post.authorId));

        return (
          <View key={reply.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <Avatar
              name={reply.authorName}
              photoURL={reply.authorPhoto}
              sticker={reply.authorId === user?.uid ? mySticker : reply.authorSticker}
              anonymous={reply.anonymous}
              size={28}
            />
            <View style={{ flex: 1, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, flexWrap: 'wrap' }}>
                  <BText variant="footnote" weight={800}>{reply.authorName}</BText>
                  <BText variant="caption1" color={C.soft}>{formatRelativeTime(reply.createdAtMs)}</BText>
                </View>

                {canDelete && (
                  confirmDeleteId === reply.id ? (
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      <Pressable onPress={() => void handleDeleteReply(reply.id)} style={{ backgroundColor: C.berry, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <BText variant="caption2" weight={800} color="#FFFFFF">Hapus</BText>
                      </Pressable>
                      <Pressable onPress={() => setConfirmDeleteId(null)} style={{ backgroundColor: C.card, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: C.line }}>
                        <BText variant="caption2" color={C.soft}>Batal</BText>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => setConfirmDeleteId(reply.id)} accessibilityLabel="Hapus balasan">
                      <Glyph name="trash" size={14} color={C.soft} />
                    </Pressable>
                  )
                )}
              </View>
              <BText variant="footnote" color={C.ink} style={{ marginTop: 2 }}>{reply.content}</BText>
            </View>
          </View>
        );
      })}

      {/* Reply Composer */}
      <View style={{ gap: 6, marginTop: 2 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            value={draft}
            maxLength={MAX_REPLY_LEN}
            onChangeText={setDraft}
            placeholder={user ? `Balas ke ${post.authorName}…` : 'Masuk dulu untuk ikut membalas…'}
            placeholderTextColor={C.soft}
            onSubmitEditing={() => void handleReplySubmit()}
            style={{
              flex: 1,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: C.paper,
              borderWidth: 1.5,
              borderColor: C.line,
              fontSize: 13.5,
              ...font(600),
              color: C.ink,
            }}
          />
          <Pressable
            disabled={submitting || (Boolean(user) && !draft.trim())}
            onPress={() => void handleReplySubmit()}
            accessibilityLabel="Kirim balasan"
            style={{
              width: 34,
              height: 34,
              borderRadius: 16,
              backgroundColor: C.berry,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Glyph name="send" size={14} color="#FFFFFF" />
          </Pressable>
        </View>
        {!!user && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Pressable
              onPress={() => setAnon((v) => !v)}
              style={{
                borderRadius: 999,
                paddingHorizontal: 8,
                paddingVertical: 4,
                backgroundColor: anon ? C.lilac : 'transparent',
                borderWidth: 1,
                borderColor: anon ? C.violet : C.line,
              }}
            >
              <BText variant="caption2" weight={700} color={anon ? C.violet : C.soft}>
                {anon ? 'Balas sebagai Anonim' : 'Balas anonim'}
              </BText>
            </Pressable>
            <BText variant="caption1" color={C.soft} tabular>{draft.length}/{MAX_REPLY_LEN}</BText>
          </View>
        )}
      </View>
    </View>
  );
});

const PostCard = React.memo(function PostCard({
  post,
  userVote,
  reported,
  expanded,
  user,
  authorName,
  mySticker,
  onVote,
  onReport,
  onToggleReplies,
  onDeletePost,
  onCopyPost,
  onPreviewImage,
  onRequireAuth,
  onToast,
  onAiUsed,
  copiedId,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [revealFlagged, setRevealFlagged] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('hoaks');
  const [reportNote, setReportNote] = useState('');
  const [reporting, setReporting] = useState(false);

  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const cachedRepliesRef = useRef(null);

  const topicMeta = TOPIC_MAP[post.topic] || TOPIC_MAP.umum;
  const isOwner = Boolean(user && user.uid === post.authorId);
  const copied = copiedId === post.id;
  const netScore = post.upCount - post.downCount;
  const isHiddenByReports = post.reportCount >= 3 && !revealFlagged;

  const handleRepliesLoaded = useCallback((_pid, list) => {
    cachedRepliesRef.current = list;
  }, []);

  const runAI = async (mode, customQ) => {
    if (aiLoading) return;
    if (mode === 'ask' && !(customQ ?? aiQuestion).trim()) return;
    setShowAI(true);
    setAiLoading(true);
    setAiError('');
    try {
      let threadReplies = cachedRepliesRef.current;
      if (!threadReplies && post.replyCount > 0) {
        threadReplies = await fetchRepliesOnce(post.id).catch(() => []);
        cachedRepliesRef.current = threadReplies;
      }
      const res = await askCommunityAI({
        mode,
        postContent: post.content,
        topic: post.topic,
        authorName: post.authorName,
        replies: (threadReplies || []).slice(0, 10).map((r) => ({ authorName: r.authorName, content: r.content })),
        ...(post.imageData ? { imageData: post.imageData } : {}),
        ...(mode === 'ask' ? { question: (customQ ?? aiQuestion).trim() } : {}),
      });
      setAiResult(res);
      onAiUsed?.();
      if (mode === 'ask') setAiQuestion('');
    } catch (err) {
      setAiError(err?.message || 'AI belum bisa merespons saat ini.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleReportSubmit = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (reporting || reported) return;
    setReporting(true);
    try {
      await onReport(post.id, reportReason, reportNote);
      setShowReport(false);
      setReportNote('');
    } finally {
      setReporting(false);
    }
  };

  const vStyle = verdictStyle(aiResult?.verdict);
  return (
    <Sketch pad={13} lift={2}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ alignItems: 'center', width: 40 }}>
          <Avatar
            name={post.authorName}
            photoURL={post.authorPhoto}
            sticker={post.authorId === user?.uid ? mySticker : post.authorSticker}
            anonymous={post.anonymous}
            size={38}
          />
          {(expanded || showAI || post.replyCount > 0) && (
            <View style={{ width: 2, flex: 1, minHeight: 10, marginTop: 6, borderRadius: 4, backgroundColor: expanded || showAI ? C.violet : C.line, opacity: expanded || showAI ? 0.5 : 0.8 }} />
          )}
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 }}>
              <BText variant="subheadline" weight={800} color={C.ink}>{post.authorName}</BText>
              {post.anonymous && (
                <View style={{ backgroundColor: C.lilac, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <BText variant="caption2" weight={800} color={C.violet}>Anonim</BText>
                </View>
              )}
              <BText variant="caption1" color={C.soft}>• {formatRelativeTime(post.createdAtMs)}</BText>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ backgroundColor: topicMeta.tint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                <BText variant="caption2" weight={800} color={topicMeta.ink}>#{topicMeta.label}</BText>
              </View>
              {isOwner && (
                confirmDelete ? (
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <Pressable onPress={() => onDeletePost(post.id)} style={{ backgroundColor: C.berry, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                      <BText variant="caption2" weight={800} color="#FFFFFF">Hapus</BText>
                    </Pressable>
                    <Pressable onPress={() => setConfirmDelete(false)} style={{ backgroundColor: C.card, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: C.line }}>
                      <BText variant="caption2" color={C.soft}>Batal</BText>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable onPress={() => setConfirmDelete(true)} accessibilityLabel="Hapus postingan">
                    <Glyph name="trash" size={14} color={C.soft} />
                  </Pressable>
                )
              )}
            </View>
          </View>

          {isHiddenByReports ? (
            <View style={{ marginVertical: 8, padding: 12, borderRadius: 16, backgroundColor: C.sun, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <BText variant="footnote" color={C.amberInk}>Utas ini mendapat {post.reportCount} laporan komunitas.</BText>
              <Pressable onPress={() => setRevealFlagged(true)} style={{ backgroundColor: C.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: `${C.amberInk}44` }}>
                <BText variant="caption1" weight={800} color={C.amberInk}>Lihat isi</BText>
              </Pressable>
            </View>
          ) : (
            <>
              <BText variant="footnote" color={C.ink} style={{ marginTop: 4, marginBottom: 6 }}>{post.content}</BText>
              {!!post.imageData && (
                <Pressable onPress={() => onPreviewImage(post.imageData)} style={{ marginBottom: 8, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: C.line }}>
                  <Image source={{ uri: post.imageData }} style={{ width: '100%', height: 220 }} resizeMode="cover" />
                </Pressable>
              )}
            </>
          )}

          {/* Action Bar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: 999,
                  backgroundColor: userVote === 1 ? C.mint : userVote === -1 ? C.blush : C.paper,
                  borderWidth: 1,
                  borderColor: userVote === 1 ? `${C.leaf}55` : userVote === -1 ? `${C.berry}55` : C.line,
                  paddingHorizontal: 6,
                  paddingVertical: 4,
                  gap: 6,
                }}
              >
                <Pressable onPress={() => onVote(post, 1)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Pop on={userVote === 1}>
                    <Glyph name="up" size={14} color={userVote === 1 ? C.leaf : C.soft} fill={userVote === 1 ? C.leaf : 'none'} />
                  </Pop>
                  <BText variant="caption1" weight={800} tabular color={userVote === 1 ? C.leaf : C.ink}>{post.upCount}</BText>
                </Pressable>
                <BText variant="caption1" weight={800} tabular color={netScore > 0 ? C.leaf : netScore < 0 ? C.berry : C.soft}>
                  {netScore > 0 ? `+${netScore}` : netScore}
                </BText>
                <Pressable onPress={() => onVote(post, -1)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Glyph name="down" size={14} color={userVote === -1 ? C.berry : C.soft} fill={userVote === -1 ? C.berry : 'none'} />
                  {post.downCount > 0 && <BText variant="caption1" tabular color={userVote === -1 ? C.berry : C.soft}>{post.downCount}</BText>}
                </Pressable>
              </View>

              <Pressable
                onPress={() => onToggleReplies(post.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: expanded ? C.lilac : 'transparent',
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                }}
              >
                <Glyph name="chat" size={15} color={expanded ? C.violet : C.soft} />
                <BText variant="footnote" tabular color={expanded ? C.violet : C.soft}>{post.replyCount}</BText>
              </Pressable>

              <Pressable
                onPress={() => {
                  const next = !showAI;
                  setShowAI(next);
                  if (next && !aiResult && !aiLoading) void runAI('fact_check');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: showAI || aiResult ? C.violet : C.line,
                  backgroundColor: showAI || aiResult ? C.lilac : C.paper,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                }}
              >
                <Glyph name="sparkles" size={13} color={showAI || aiResult ? C.violet : C.soft} />
                <BText variant="caption1" weight={800} color={showAI || aiResult ? C.violet : C.ink}>Cek AI</BText>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={() => onCopyPost(post)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Glyph name={copied ? 'check' : 'share'} size={15} color={copied ? C.leaf : C.soft} />
                {copied && <BText variant="caption1" color={C.leaf}>Dibagikan</BText>}
              </Pressable>
              {!isOwner && (
                <Pressable
                  onPress={() => {
                    if (!user) { onRequireAuth(); return; }
                    if (reported) { onToast('Kamu sudah melaporkan utas ini.'); return; }
                    setShowReport((v) => !v);
                  }}
                >
                  <Glyph name="flag" size={14} color={reported || showReport ? C.berry : C.soft} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Report Drawer */}
          {showReport && !reported && (
            <View style={{ marginTop: 8, padding: 12, borderRadius: 16, backgroundColor: C.blush, borderWidth: 1, borderColor: `${C.berry}44`, gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <BText variant="footnote" weight={800} color={C.berry}>Laporkan utas ini</BText>
                <Pressable onPress={() => setShowReport(false)}>
                  <Glyph name="close" size={15} color={C.berry} />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {REPORT_REASONS.map((r) => (
                  <Chip key={r.id} label={r.label} on={reportReason === r.id} fill={C.berry} onPress={() => setReportReason(r.id)} />
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Box value={reportNote} onChangeText={setReportNote} placeholder="Catatan singkat (opsional)…" maxLength={200} style={{ flex: 1 }} />
                <Button label={reporting ? 'Mengirim…' : 'Kirim'} size="sm" fill={C.berry} color="#FFFFFF" disabled={reporting} onPress={() => void handleReportSubmit()} />
              </View>
            </View>
          )}

          {/* AI Fact-Check & Q&A Drawer */}
          {showAI && (
            <View style={{ marginTop: 8, padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1.5, borderColor: `${C.violet}33`, gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <BText variant="footnote" weight={800} color={C.violet}>Asisten Fakta Tide</BText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Pressable disabled={aiLoading} onPress={() => void runAI('fact_check')} style={{ backgroundColor: C.lilac, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}>
                    <BText variant="caption1" weight={800} color={C.violet}>Cek kebenaran</BText>
                  </Pressable>
                  <Pressable onPress={() => setShowAI(false)}>
                    <Glyph name="close" size={15} color={C.soft} />
                  </Pressable>
                </View>
              </View>

              {aiLoading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                  <ActivityIndicator size="small" color={C.violet} />
                  <BText variant="footnote" color={C.soft}>Menganalisis utas dan referensi kesehatan…</BText>
                </View>
              ) : aiError ? (
                <BText variant="footnote" color={C.berry}>{aiError}</BText>
              ) : aiResult ? (
                <View style={{ gap: 6 }}>
                  {!!aiResult.verdict && (
                    <View style={{ alignSelf: 'flex-start', backgroundColor: vStyle.bg, borderWidth: 1, borderColor: vStyle.border, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                      <BText variant="caption1" weight={800} color={vStyle.ink}>{aiResult.verdict}</BText>
                    </View>
                  )}
                  <BText variant="footnote" color={C.ink}>{aiResult.answer}</BText>
                  {aiResult.sources?.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                      {aiResult.sources.map((src) => (
                        <Pressable
                          key={src.url}
                          onPress={() => void Linking.openURL(src.url)}
                          style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}
                        >
                          <BText variant="caption2" weight={700} color={C.violet}>{src.title || src.url}</BText>
                        </Pressable>
                      ))}
                    </View>
                  )}
                </View>
              ) : null}

              {/* Ask follow-up about thread */}
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <TextInput
                  value={aiQuestion}
                  maxLength={240}
                  onChangeText={setAiQuestion}
                  placeholder="Tanya AI soal utas ini…"
                  placeholderTextColor={C.soft}
                  onSubmitEditing={() => void runAI('ask')}
                  style={{
                    flex: 1,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: C.card,
                    borderWidth: 1,
                    borderColor: C.line,
                    fontSize: 13,
                    ...font(600),
                    color: C.ink,
                  }}
                />
                <Button
                  size="sm"
                  label="Tanya"
                  fill={C.violet}
                  color="#FFFFFF"
                  disabled={aiLoading || !aiQuestion.trim()}
                  onPress={() => void runAI('ask')}
                />
              </View>
            </View>
          )}

          {expanded && (
            <ThreadReplies
              post={post}
              user={user}
              authorName={authorName}
              mySticker={mySticker}
              onRequireAuth={onRequireAuth}
              onToast={onToast}
              onRepliesLoaded={handleRepliesLoaded}
            />
          )}
        </View>
      </View>
    </Sketch>
  );
});

export const Community = React.memo(function Community({
  user,
  profile,
  displayName,
  onPostCreated,
  onAiUsed,
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [topicFilter, setTopicFilter] = useState('semua');
  const [sortMode, setSortMode] = useState('terbaru');
  const [queryText, setQueryText] = useState('');

  const [draft, setDraft] = useState('');
  const [composerTopic, setComposerTopic] = useState('umum');
  const [anonymous, setAnonymous] = useState(false);
  const [imageData, setImageData] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [posting, setPosting] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [userVotes, setUserVotes] = useState(() => new Map());
  const [reportedIds, setReportedIds] = useState(() => new Set());
  const [copiedId, setCopiedId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [toast, setToast] = useState('');
  const [showAuthCard, setShowAuthCard] = useState(false);
  const [authBusy, setAuthBusy] = useState(null);
  const [authMsg, setAuthMsg] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authReg, setAuthReg] = useState(false);

  const votingIdsRef = useRef(new Set());
  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3400);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    const unsub = subscribePosts(
      (list) => {
        setPosts(list);
        setLoading(false);
      },
      () => {
        setLoadError('Utas komunitas belum bisa dimuat saat ini. Periksa koneksimu lalu muat ulang.');
        setLoading(false);
      },
      40,
    );
    return () => unsub();
  }, []);

  const postIdsKey = useMemo(() => posts.map((p) => p.id).join(','), [posts]);

  useEffect(() => {
    if (!user?.uid || !posts.length) {
      setUserVotes(new Map());
      setReportedIds(new Set());
      return;
    }
    let cancelled = false;
    const ids = posts.slice(0, 40).map((p) => p.id);
    Promise.all([
      fetchUserVotes(ids, user.uid),
      fetchUserReportedPostIds(ids, user.uid),
    ]).then(([votesMap, reportedSet]) => {
      if (cancelled) return;
      setUserVotes(votesMap);
      setReportedIds(reportedSet);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [user?.uid, postIdsKey, posts]);

  const handleImagePick = async () => {
    if (!user) {
      setShowAuthCard(true);
      return;
    }
    setImageBusy(true);
    try {
      const dataUrl = await pickImageAsDataUrl({ maxBytes: 240_000 });
      if (dataUrl) setImageData(dataUrl);
    } catch (err) {
      showToast(err?.message || 'Gagal memilih gambar.');
    } finally {
      setImageBusy(false);
    }
  };

  const handlePublish = async () => {
    if (!user) {
      setShowAuthCard(true);
      return;
    }
    const clean = draft.trim();
    if (!clean || posting) return;
    setPosting(true);
    try {
      await createPost({
        authorId: user.uid,
        authorName: displayName || user.displayName || 'Sahabat Tide',
        authorPhoto: profile.photoURL && !profile.photoURL.startsWith('data:') ? profile.photoURL : user.photoURL || undefined,
        authorSticker: profile.favoriteSticker,
        content: clean,
        topic: composerTopic,
        anonymous,
        ...(imageData ? { imageData } : {}),
      });
      setDraft('');
      setImageData('');
      onPostCreated?.();
      showToast('Utas berhasil dibagikan ke komunitas!');
    } catch {
      showToast('Gagal menerbitkan utas. Pastikan akun sudah terverifikasi.');
    } finally {
      setPosting(false);
    }
  };

  const handleVote = useCallback(async (post, target) => {
    if (!user) {
      setShowAuthCard(true);
      return;
    }
    if (votingIdsRef.current.has(post.id)) return;
    votingIdsRef.current.add(post.id);

    const prevVote = userVotes.get(post.id) ?? 0;
    const nextVote = prevVote === target ? 0 : target;
    const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
    const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);

    setUserVotes((prev) => {
      const next = new Map(prev);
      if (nextVote === 0) next.delete(post.id);
      else next.set(post.id, nextVote);
      return next;
    });
    setPosts((prev) => prev.map((it) => (it.id === post.id ? { ...it, upCount: Math.max(0, it.upCount + upDelta), downCount: Math.max(0, it.downCount + downDelta) } : it)));

    try {
      await castPostVote(post.id, user.uid, prevVote, nextVote);
    } catch {
      setUserVotes((prev) => {
        const next = new Map(prev);
        if (prevVote === 0) next.delete(post.id);
        else next.set(post.id, prevVote);
        return next;
      });
      setPosts((prev) => prev.map((it) => (it.id === post.id ? { ...it, upCount: Math.max(0, it.upCount - upDelta), downCount: Math.max(0, it.downCount - downDelta) } : it)));
      showToast('Gagal menyimpan suara. Coba lagi.');
    } finally {
      votingIdsRef.current.delete(post.id);
    }
  }, [user, userVotes, showToast]);

  const handleReport = useCallback(async (postId, reason, note) => {
    if (!user) {
      setShowAuthCard(true);
      return;
    }
    try {
      await reportPost(postId, user.uid, reason, note);
      setReportedIds((prev) => new Set(prev).add(postId));
      setPosts((prev) => prev.map((it) => (it.id === postId ? { ...it, reportCount: it.reportCount + 1 } : it)));
      showToast('Laporan diterima. Terima kasih sudah menjaga ruang aman Tide.');
    } catch {
      showToast('Gagal mengirim laporan. Coba lagi sebentar.');
    }
  }, [user, showToast]);

  const handleToggleReplies = useCallback((postId) => {
    setExpandedId((prev) => (prev === postId ? null : postId));
  }, []);

  const handleDeletePost = useCallback(async (postId) => {
    try {
      await deletePost(postId);
      if (expandedId === postId) setExpandedId(null);
      showToast('Utas berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus utas.');
    }
  }, [expandedId, showToast]);

  const handleCopyPost = useCallback(async (post) => {
    try {
      await shareText(`"${post.content}" — ${post.authorName} di Tide`);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId((prev) => (prev === post.id ? null : prev)), 2000);
    } catch {
      showToast('Tidak bisa membagikan utas.');
    }
  }, [showToast]);

  const handleRequireAuth = useCallback(() => setShowAuthCard(true), []);

  const visiblePosts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      if (topicFilter !== 'semua' && p.topic !== topicFilter) return false;
      if (q && !p.content.toLowerCase().includes(q) && !p.authorName.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortMode === 'teratas') {
      return [...filtered].sort((a, b) => b.upCount - b.downCount - (a.upCount - a.downCount) || b.createdAtMs - a.createdAtMs);
    }
    if (sortMode === 'populer') {
      return [...filtered].sort((a, b) => b.upCount + b.replyCount * 2 - (a.upCount + a.replyCount * 2) || b.createdAtMs - a.createdAtMs);
    }
    return filtered;
  }, [posts, topicFilter, queryText, sortMode]);

  const authorLabel = displayName || user?.displayName || 'Sahabat Tide';

  return (
    <View style={{ gap: 12 }}>
      {/* Composer */}
      <Sketch pad={13} lift={2.5}>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <Avatar
              name={authorLabel}
              photoURL={profile.photoURL && !profile.photoURL.startsWith('data:') ? profile.photoURL : user?.photoURL || undefined}
              sticker={profile.favoriteSticker}
              anonymous={anonymous}
              size={38}
            />
            <View style={{ flex: 1 }}>
              <TextInput
                multiline
                maxLength={MAX_POST_LEN}
                value={draft}
                onChangeText={setDraft}
                onFocus={() => { if (!user) setShowAuthCard(true); }}
                placeholder="Lagi mikirin apa hari ini? Cerita atau tanya ke komunitas Tide…"
                placeholderTextColor={C.soft}
                style={{
                  minHeight: 58,
                  fontSize: 15,
                  ...font(600),
                  color: C.ink,
                  padding: 0,
                  textAlignVertical: 'top',
                }}
              />
              {!!imageData && (
                <View style={{ position: 'relative', marginTop: 8, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: C.line }}>
                  <Image source={{ uri: imageData }} style={{ width: '100%', height: 180 }} resizeMode="cover" />
                  <Pressable
                    onPress={() => setImageData('')}
                    style={{ position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 12, backgroundColor: 'rgba(53,35,79,0.78)', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Glyph name="close" size={13} color="#FFFFFF" />
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingLeft: 48 }}>
            {COMMUNITY_TOPICS.map((t) => {
              const active = composerTopic === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setComposerTopic(t.id)}
                  style={{
                    borderRadius: 999,
                    borderWidth: active ? 1.5 : 1,
                    borderColor: active ? t.ink : C.line,
                    backgroundColor: active ? t.tint : C.paper,
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                  }}
                >
                  <BText variant="caption1" weight={800} color={active ? t.ink : C.soft}>#{t.label}</BText>
                </Pressable>
              );
            })}
          </View>

          <RoughLine />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Pressable
                disabled={imageBusy}
                onPress={() => void handleImagePick()}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  borderRadius: 999,
                  borderWidth: 1.5,
                  borderColor: imageData ? C.leaf : C.line,
                  backgroundColor: imageData ? C.mint : C.paper,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <Glyph name="camera" size={14} color={imageData ? C.leaf : C.soft} />
                <BText variant="caption1" weight={800} color={imageData ? C.leaf : C.soft}>
                  {imageBusy ? 'Memproses…' : imageData ? 'Ganti foto' : 'Tambah foto'}
                </BText>
              </Pressable>

              <Pressable
                onPress={() => setAnonymous((v) => !v)}
                style={{
                  borderRadius: 999,
                  borderWidth: 1.5,
                  borderColor: anonymous ? C.violet : C.line,
                  backgroundColor: anonymous ? C.lilac : C.paper,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                }}
              >
                <BText variant="caption1" weight={800} color={anonymous ? C.violet : C.soft}>
                  {anonymous ? 'Anonim aktif' : 'Anonim'}
                </BText>
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <BText variant="caption1" tabular color={draft.length > MAX_POST_LEN - 40 ? C.berry : C.soft}>
                {draft.length}/{MAX_POST_LEN}
              </BText>
              <Button
                label={posting ? 'Mengirim…' : user ? 'Kirim utas' : 'Masuk & kirim'}
                fill={C.berry}
                color="#FFFFFF"
                size="sm"
                disabled={posting || imageBusy || (Boolean(user) && !draft.trim())}
                onPress={() => void handlePublish()}
              />
            </View>
          </View>
        </View>
      </Sketch>

      {/* Sort & Search & Topic Filters */}
      <View style={{ gap: 8 }}>
        <Tabs
          value={sortMode}
          onChange={setSortMode}
          items={[
            { id: 'terbaru', label: 'Terbaru' },
            { id: 'teratas', label: 'Teratas' },
            { id: 'populer', label: 'Populer' },
          ]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 999, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 6, gap: 8 }}>
          <Glyph name="search" size={15} color={C.soft} />
          <TextInput
            value={queryText}
            onChangeText={setQueryText}
            placeholder="Cari cerita, topik, atau tips…"
            placeholderTextColor={C.soft}
            style={{ flex: 1, fontSize: 13.5, ...font(600), color: C.ink, padding: 0 }}
          />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip label="Semua" on={topicFilter === 'semua'} onPress={() => setTopicFilter('semua')} />
          {COMMUNITY_TOPICS.map((t) => (
            <Chip key={t.id} label={t.label} on={topicFilter === t.id} fill={t.tint} onPress={() => setTopicFilter(t.id)} />
          ))}
        </View>
      </View>

      {/* Toast */}
      {!!toast && (
        <FadeIn y={6}>
          <View style={{ alignSelf: 'center', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.card, opacity: 0.94, borderWidth: 1, borderColor: C.line }}>
            <BText variant="footnote" weight={700} color={C.ink} style={{ textAlign: 'center' }}>{toast}</BText>
          </View>
        </FadeIn>
      )}

      {/* Feed */}
      {loading ? (
        <Sketch pad={24} style={{ alignItems: 'center', gap: 8 }}>
          <ActivityIndicator color={C.berry} />
          <BText variant="footnote" color={C.soft}>Memuat utas terbaru…</BText>
        </Sketch>
      ) : loadError ? (
        <Sketch fill={C.sun} pad={16}>
          <BText color={C.amberInk} style={{ textAlign: 'center' }}>{loadError}</BText>
        </Sketch>
      ) : visiblePosts.length === 0 ? (
        <Sketch pad={24} style={{ alignItems: 'center', gap: 6 }}>
          <Mascot phase="komunitas" size={100} animate={false} />
          <BText title variant="title3" style={{ textAlign: 'center' }}>
            {posts.length === 0 ? 'Belum ada utas di sini' : 'Tidak ada utas yang cocok'}
          </BText>
          <BText variant="subheadline" color={C.soft} style={{ textAlign: 'center' }}>
            {posts.length === 0
              ? 'Yuk jadi yang pertama menyapa atau berbagi tips siklus hari ini!'
              : 'Coba pilih topik lain atau hapus kata pencarian.'}
          </BText>
        </Sketch>
      ) : (
        <View style={{ gap: 12 }}>
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              userVote={userVotes.get(post.id) ?? 0}
              reported={reportedIds.has(post.id)}
              expanded={expandedId === post.id}
              user={user}
              authorName={authorLabel}
              mySticker={profile.favoriteSticker}
              onVote={handleVote}
              onReport={handleReport}
              onToggleReplies={handleToggleReplies}
              onDeletePost={handleDeletePost}
              onCopyPost={handleCopyPost}
              onPreviewImage={setLightboxImage}
              onRequireAuth={handleRequireAuth}
              onToast={showToast}
              onAiUsed={onAiUsed}
              copiedId={copiedId}
            />
          ))}
        </View>
      )}

      {/* Auth Modal */}
      <Modal visible={showAuthCard && !user} transparent animationType="fade" onRequestClose={() => setShowAuthCard(false)}>
        <Pressable onPress={() => setShowAuthCard(false)} style={{ flex: 1, backgroundColor: 'rgba(30,18,48,0.56)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <Pressable onPress={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400 }}>
            <Sketch fill={C.card} pad={18} lift={4}>
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <BText title variant="title3">Masuk untuk ikut mengobrol</BText>
                    <BText variant="footnote" color={C.soft}>
                      Baca semua utas dengan bebas. Masuk dulu untuk kirim utas, foto, vote, atau membalas.
                    </BText>
                  </View>
                  <Pressable onPress={() => setShowAuthCard(false)}>
                    <Glyph name="close" size={18} color={C.soft} />
                  </Pressable>
                </View>

                {Platform.OS === 'web' && (
                  <View style={{ gap: 8 }}>
                    <Button
                      label={authBusy === 'google' ? 'Menghubungkan…' : 'Masuk dengan Google'}
                      fill={C.card}
                      disabled={authBusy !== null}
                      onPress={async () => {
                        setAuthBusy('google'); setAuthMsg('');
                        try { await signInWithGoogle(); setShowAuthCard(false); }
                        catch (e) { setAuthMsg(formatAuthError(e, 'google')); }
                        finally { setAuthBusy(null); }
                      }}
                    />
                    <Button
                      label={authBusy === 'apple' ? 'Menghubungkan…' : 'Masuk dengan Apple'}
                      fill="#1F1B2E"
                      color="#FFFFFF"
                      disabled={authBusy !== null}
                      onPress={async () => {
                        setAuthBusy('apple'); setAuthMsg('');
                        try { await signInWithApple(); setShowAuthCard(false); }
                        catch (e) { setAuthMsg(formatAuthError(e, 'apple')); }
                        finally { setAuthBusy(null); }
                      }}
                    />
                  </View>
                )}

                <View style={{ gap: 8, backgroundColor: C.card, borderRadius: 16, padding: 12 }}>
                  <Box value={authEmail} onChangeText={setAuthEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" />
                  <Box value={authPass} onChangeText={setAuthPass} placeholder="Kata sandi (min. 6 karakter)" secureTextEntry />
                  <Button
                    label={authBusy === 'email' ? 'Memproses…' : authReg ? 'Daftar & masuk' : 'Masuk dengan Email'}
                    fill={C.berry}
                    color="#FFFFFF"
                    disabled={authBusy !== null}
                    onPress={async () => {
                      setAuthBusy('email'); setAuthMsg('');
                      try {
                        if (authReg) await signUpWithEmail(authEmail, authPass, authorLabel);
                        else await signInWithEmail(authEmail, authPass);
                        setShowAuthCard(false);
                      } catch (e) {
                        setAuthMsg(formatAuthError(e, 'email'));
                      } finally {
                        setAuthBusy(null);
                      }
                    }}
                  />
                  <Pressable onPress={() => setAuthReg((v) => !v)}>
                    <BText variant="caption1" weight={700} color={C.violet} style={{ textAlign: 'center' }}>
                      {authReg ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar baru'}
                    </BText>
                  </Pressable>
                </View>

                {!!authMsg && <BText variant="footnote" color={C.berry}>{authMsg}</BText>}
              </View>
            </Sketch>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Fullscreen Image Lightbox */}
      <Modal visible={Boolean(lightboxImage)} transparent animationType="fade" onRequestClose={() => setLightboxImage(null)}>
        <Pressable onPress={() => setLightboxImage(null)} style={{ flex: 1, backgroundColor: 'rgba(30,18,48,0.88)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Pressable
            onPress={() => setLightboxImage(null)}
            style={{ position: 'absolute', top: 44, right: 20, width: 38, height: 38, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}
          >
            <Glyph name="close" size={20} color="#FFFFFF" />
          </Pressable>
          {!!lightboxImage && (
            <Image source={{ uri: lightboxImage }} style={{ width: '100%', height: '75%', borderRadius: 20 }} resizeMode="contain" />
          )}
        </Pressable>
      </Modal>
    </View>
  );
});
