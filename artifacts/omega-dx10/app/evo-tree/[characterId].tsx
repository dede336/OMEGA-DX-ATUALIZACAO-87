import React, { useMemo, useRef, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions,
  Image, Animated, Easing, Modal, Pressable,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import {
  CHARACTERS, EVOLUTIONS, ALTERNATE_EVOLUTIONS, EXTRA_ALTERNATE_EVOLUTIONS,
  FUSIONS, RARITY_COLORS, RARITY_LABELS, RarityId, TAMERS, ITEM_NAMES,
  HARDCODED_CUSTOM_ALTERNATE_EVOLUTIONS,
} from '@/constants/gameData';
import { getCharacter } from '@/constants/extendedCharacters';
import { CharacterAvatar } from '@/components/GameComponents';
import { pixelStyle } from '@/constants/pixelStyle';
import { useGame } from '@/context/GameContext';

// ─── Stage sizes ─────────────────────────────────────────────────────────────

const STAGE_AVATAR_SIZE: Record<RarityId, number> = {
  EGG:       52,
  BABY:      60,
  TRAINING:  68,
  COMMON:    76,
  RARE:      82,
  EPIC:      88,
  LEGENDARY: 92,
  ULTRA:     96,
  BURST:     96,
};

// ─── Evolution conditions ──────────────────────────────────────────────────────

type EvoConditions = {
  fromId: string;
  requiredLevel?: number;
  requiredItem?: string;
  requiredSacrificeCharacter?: string;
  requiredSacrificeCharacters?: string[];
};

// ─── Tree data structure ──────────────────────────────────────────────────────

type TreeNode = {
  id: string;
  children: TreeNode[];
  conditions?: EvoConditions;
};

function buildReverseMap(): Record<string, string[]> {
  const rev: Record<string, string[]> = {};
  for (const [fromId, { evolvesTo }] of Object.entries(EVOLUTIONS)) {
    if (!rev[evolvesTo]) rev[evolvesTo] = [];
    rev[evolvesTo].push(fromId);
  }
  for (const [fromId, { evolvesTo }] of Object.entries(ALTERNATE_EVOLUTIONS)) {
    if (!rev[evolvesTo]) rev[evolvesTo] = [];
    if (!rev[evolvesTo].includes(fromId)) rev[evolvesTo].push(fromId);
  }
  for (const [fromId, { evolvesTo }] of Object.entries(EXTRA_ALTERNATE_EVOLUTIONS)) {
    if (!rev[evolvesTo]) rev[evolvesTo] = [];
    if (!rev[evolvesTo].includes(fromId)) rev[evolvesTo].push(fromId);
  }
  return rev;
}

function findRoot(charId: string, reverseMap: Record<string, string[]>, visited = new Set<string>()): string {
  if (visited.has(charId)) return charId;
  visited.add(charId);
  const predecessors = reverseMap[charId];
  if (!predecessors || predecessors.length === 0) return charId;
  return findRoot(predecessors[0], reverseMap, visited);
}

function getConditionsForChild(parentId: string, childId: string): EvoConditions | undefined {
  const main = EVOLUTIONS[parentId];
  if (main?.evolvesTo === childId) {
    return { fromId: parentId, requiredLevel: main.requiredLevel, requiredItem: main.requiredItem, requiredSacrificeCharacter: (main as any).requiredSacrificeCharacter, requiredSacrificeCharacters: (main as any).requiredSacrificeCharacters };
  }
  const alt = ALTERNATE_EVOLUTIONS[parentId];
  if (alt?.evolvesTo === childId) {
    return { fromId: parentId, requiredLevel: alt.requiredLevel, requiredItem: alt.requiredItem, requiredSacrificeCharacter: (alt as any).requiredSacrificeCharacter, requiredSacrificeCharacters: (alt as any).requiredSacrificeCharacters };
  }
  const ext = EXTRA_ALTERNATE_EVOLUTIONS[parentId];
  if (ext?.evolvesTo === childId) {
    return { fromId: parentId, requiredLevel: ext.requiredLevel, requiredItem: ext.requiredItem, requiredSacrificeCharacter: (ext as any).requiredSacrificeCharacter };
  }
  const hc = HARDCODED_CUSTOM_ALTERNATE_EVOLUTIONS[parentId];
  if (hc?.evolvesTo === childId) {
    return { fromId: parentId, requiredLevel: hc.requiredLevel, requiredItem: hc.requiredItem, requiredSacrificeCharacters: hc.requiredSacrificeCharacters };
  }
  return undefined;
}

function buildTreeNode(charId: string, visited: Set<string>, parentId?: string): TreeNode {
  const mainNext  = EVOLUTIONS[charId]?.evolvesTo;
  const altNext   = ALTERNATE_EVOLUTIONS[charId]?.evolvesTo;
  const alt2Next  = EXTRA_ALTERNATE_EVOLUTIONS[charId]?.evolvesTo;

  const targets: string[] = [];
  if (mainNext && !visited.has(mainNext)) targets.push(mainNext);
  if (altNext && altNext !== mainNext && !visited.has(altNext)) targets.push(altNext);
  if (alt2Next && alt2Next !== mainNext && alt2Next !== altNext && !visited.has(alt2Next)) targets.push(alt2Next);

  const nextVisited = new Set(visited);
  for (const t of targets) nextVisited.add(t);

  const conditions = parentId ? getConditionsForChild(parentId, charId) : undefined;

  return {
    id: charId,
    conditions,
    children: targets.map(t => buildTreeNode(t, nextVisited, charId)),
  };
}

// ─── Animated lens-flare glow behind avatar ───────────────────────────────────

function LensFlareAura({ size, tintColor }: { size: number; tintColor?: string }) {
  const rotate = useRef(new Animated.Value(0)).current;
  const pulse  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotate, { toValue: 1, duration: 8000, easing: Easing.linear, useNativeDriver: false }),
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.18, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0.88, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    ).start();
  }, []);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const flareSize = size * 2.2;

  return (
    <Animated.Image
      source={require('@/assets/images/lens-flare.webp')}
      tintColor={tintColor}
      style={{ position: 'absolute', width: flareSize, height: flareSize, opacity: 0.32, transform: [{ rotate: spin }, { scale: pulse }] }}
      resizeMode="contain"
    />
  );
}

// ─── Single Digimon card ──────────────────────────────────────────────────────

function DigiCard({
  charId, isCurrent, size, tamerAccent, onPress,
}: {
  charId: string; isCurrent: boolean; size: number; tamerAccent?: string; onPress?: () => void;
}) {
  const colors = useColors();
  const char = getCharacter(charId) ?? CHARACTERS[charId];
  const name = char?.name ?? charId;
  const rarity = (char?.rarity ?? 'COMMON') as RarityId;
  const stageColor = RARITY_COLORS[rarity] ?? '#888';
  const fusionPartner = FUSIONS[charId]?.partner;
  const fusionName = fusionPartner
    ? (getCharacter(fusionPartner) ?? CHARACTERS[fusionPartner])?.name ?? fusionPartner
    : null;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.7 : 1} style={[cardStyles.wrap, { maxWidth: size + 24 }]}>
      <View style={[cardStyles.stagePill, { backgroundColor: `${stageColor}22`, borderColor: stageColor }, pixelStyle]}>
        <Text style={[cardStyles.stagePillText, { color: stageColor }]}>
          {RARITY_LABELS[rarity] ?? rarity}
        </Text>
      </View>
      <View style={[cardStyles.avatarWrap, { width: size, height: size }]}>
        {isCurrent && <LensFlareAura size={size} tintColor={tamerAccent} />}
        <CharacterAvatar characterId={charId} size={size} />
      </View>
      <Text style={[cardStyles.name, { color: isCurrent ? stageColor : colors.foreground }]} numberOfLines={2}>
        {name}
      </Text>
      {fusionName && (
        <View style={[cardStyles.fusionBadge, { backgroundColor: '#e879f922', borderColor: '#e879f966' }]}>
          <Text style={[cardStyles.fusionText, { color: '#e879f9' }]}>+ {fusionName}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const cardStyles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 5 },
  stagePill: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, alignItems: 'center', alignSelf: 'center' },
  stagePillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  avatarWrap: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  fusionBadge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  fusionText: { fontSize: 9, fontWeight: '700' },
});

// ─── Connector arrow ──────────────────────────────────────────────────────────

function ConnectorArrow({ color }: { color: string }) {
  return (
    <View style={connStyles.wrap}>
      <View style={[connStyles.line, { backgroundColor: color }]} />
      <Feather name="chevron-down" size={12} color={color} />
    </View>
  );
}

const connStyles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 2 },
  line: { width: 2, height: 14 },
});

// ─── Branch split connector (N-way) ──────────────────────────────────────────

function SplitConnector({ color, count }: { color: string; count: number }) {
  const legWidth = Math.min(100 / count, 50);
  return (
    <View style={splitStyles.forkWrap}>
      <View style={[splitStyles.stem, { backgroundColor: color }]} />
      <View style={[splitStyles.hBar, { backgroundColor: color, width: `${legWidth * count}%` as any }]} />
      <View style={[splitStyles.legsRow, { width: `${legWidth * count}%` as any }]}>
        {Array.from({ length: count }).map((_, i) => (
          <View key={i} style={[splitStyles.leg, { backgroundColor: color }]} />
        ))}
      </View>
    </View>
  );
}

const splitStyles = StyleSheet.create({
  forkWrap: { alignItems: 'center', width: '100%', paddingHorizontal: 24, marginTop: 4 },
  stem:     { width: 2, height: 12 },
  hBar:     { height: 2, alignSelf: 'center' },
  legsRow:  { flexDirection: 'row', justifyContent: 'space-around', alignSelf: 'center' },
  leg:      { width: 2, height: 12 },
});

// ─── Evolution Conditions Modal ───────────────────────────────────────────────

type SelectedNode = { charId: string; conditions?: EvoConditions };

function EvoConditionsModal({
  selected, onClose,
}: {
  selected: SelectedNode | null; onClose: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  if (!selected) return null;

  const char = getCharacter(selected.charId) ?? CHARACTERS[selected.charId];
  const rarity = (char?.rarity ?? 'COMMON') as RarityId;
  const stageColor = RARITY_COLORS[rarity] ?? '#888';
  const name = char?.name ?? selected.charId;
  const cond = selected.conditions;

  const fromChar = cond?.fromId
    ? (getCharacter(cond.fromId) ?? CHARACTERS[cond.fromId])
    : null;

  const sacrificeIds: string[] = cond?.requiredSacrificeCharacters
    ? cond.requiredSacrificeCharacters
    : cond?.requiredSacrificeCharacter
      ? [cond.requiredSacrificeCharacter]
      : [];

  const sacrificeNames = sacrificeIds.map(id => {
    const c = getCharacter(id) ?? CHARACTERS[id];
    return c?.name ?? id;
  });

  const itemName = cond?.requiredItem ? (ITEM_NAMES[cond.requiredItem] ?? cond.requiredItem) : null;

  const isRoot = !cond;

  return (
    <Modal transparent animationType="slide" visible={!!selected} onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose} />
      <View style={[modalStyles.sheet, { backgroundColor: colors.card, borderColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
        <View style={[modalStyles.handle, { backgroundColor: colors.border }]} />

        <View style={modalStyles.header}>
          <View style={[modalStyles.stagePill, { backgroundColor: `${stageColor}22`, borderColor: stageColor }]}>
            <Text style={[modalStyles.stagePillText, { color: stageColor }]}>{RARITY_LABELS[rarity] ?? rarity}</Text>
          </View>
          <CharacterAvatar characterId={selected.charId} size={72} />
          <Text style={[modalStyles.charName, { color: colors.foreground }]}>{name}</Text>
        </View>

        <View style={[modalStyles.divider, { backgroundColor: colors.border }]} />

        {isRoot ? (
          <View style={modalStyles.row}>
            <Feather name="star" size={14} color={colors.mutedForeground} />
            <Text style={[modalStyles.rowText, { color: colors.mutedForeground }]}>Forma inicial da linha evolutiva</Text>
          </View>
        ) : (
          <>
            <Text style={[modalStyles.sectionTitle, { color: colors.mutedForeground }]}>CONDIÇÕES DE EVOLUÇÃO</Text>

            {fromChar && (
              <View style={modalStyles.row}>
                <Feather name="arrow-up-circle" size={14} color={colors.mutedForeground} />
                <Text style={[modalStyles.rowLabel, { color: colors.mutedForeground }]}>Evolui de</Text>
                <Text style={[modalStyles.rowValue, { color: colors.foreground }]}>{fromChar.name}</Text>
              </View>
            )}

            {cond?.requiredLevel != null && (
              <View style={modalStyles.row}>
                <Feather name="trending-up" size={14} color="#4ade80" />
                <Text style={[modalStyles.rowLabel, { color: colors.mutedForeground }]}>Nível mínimo</Text>
                <Text style={[modalStyles.rowValue, { color: '#4ade80', fontWeight: '800' }]}>Lv. {cond.requiredLevel}</Text>
              </View>
            )}

            {itemName && (
              <View style={modalStyles.row}>
                <Feather name="package" size={14} color="#facc15" />
                <Text style={[modalStyles.rowLabel, { color: colors.mutedForeground }]}>Item necessário</Text>
                <Text style={[modalStyles.rowValue, { color: '#facc15' }]}>{itemName}</Text>
              </View>
            )}

            {sacrificeNames.length > 0 && (
              <View style={modalStyles.row}>
                <Feather name="x-circle" size={14} color="#f87171" />
                <Text style={[modalStyles.rowLabel, { color: colors.mutedForeground }]}>
                  {sacrificeNames.length === 1 ? 'Sacrifício' : 'Sacrifícios'}
                </Text>
                <Text style={[modalStyles.rowValue, { color: '#f87171' }]}>{sacrificeNames.join(', ')}</Text>
              </View>
            )}
          </>
        )}

        <TouchableOpacity style={[modalStyles.closeBtn, { backgroundColor: `${stageColor}22`, borderColor: stageColor }]} onPress={onClose}>
          <Text style={[modalStyles.closeBtnText, { color: stageColor }]}>Fechar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000066' },
  sheet: {
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    borderWidth: 1, borderBottomWidth: 0,
    paddingTop: 12, paddingHorizontal: 20, gap: 12,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 4 },
  header: { alignItems: 'center', gap: 8 },
  stagePill: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 },
  stagePillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  charName: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  divider: { height: 1 },
  sectionTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: -4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowLabel: { fontSize: 13, flex: 1 },
  rowValue: { fontSize: 13, fontWeight: '700', textAlign: 'right', flexShrink: 1 },
  rowText: { fontSize: 13, fontStyle: 'italic' },
  closeBtn: { borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginTop: 4 },
  closeBtnText: { fontSize: 14, fontWeight: '800' },
});

// ─── Recursive tree node view ─────────────────────────────────────────────────

function TreeNodeView({
  node, currentId, availWidth, tamerAccent, onSelect,
}: {
  node: TreeNode; currentId: string; availWidth: number; tamerAccent?: string;
  onSelect: (node: TreeNode) => void;
}) {
  const colors = useColors();
  const char = getCharacter(node.id) ?? CHARACTERS[node.id];
  const rarity = (char?.rarity ?? 'COMMON') as RarityId;
  const size = Math.round(Math.min((STAGE_AVATAR_SIZE[rarity] ?? 76) * 0.85, availWidth - 20));

  const { children } = node;
  const childCount = children.length;
  const childW = childCount > 1
    ? Math.floor((availWidth - 4 * (childCount - 1)) / childCount)
    : availWidth;

  return (
    <View style={{ alignItems: 'center', width: availWidth }}>
      <DigiCard
        charId={node.id}
        isCurrent={node.id === currentId}
        size={size}
        tamerAccent={tamerAccent}
        onPress={() => onSelect(node)}
      />

      {childCount === 1 && (
        <>
          <ConnectorArrow color={colors.border} />
          <TreeNodeView node={children[0]} currentId={currentId} availWidth={availWidth} tamerAccent={tamerAccent} onSelect={onSelect} />
        </>
      )}

      {childCount > 1 && (
        <>
          <SplitConnector color={colors.border} count={childCount} />
          <View style={{ flexDirection: 'row', width: availWidth, justifyContent: 'space-around', alignItems: 'flex-start' }}>
            {children.map(child => (
              <TreeNodeView
                key={child.id}
                node={child}
                currentId={currentId}
                availWidth={childW}
                tamerAccent={tamerAccent}
                onSelect={onSelect}
              />
            ))}
          </View>
        </>
      )}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function EvoTreeScreen() {
  const { characterId } = useLocalSearchParams<{ characterId: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const screenW = Dimensions.get('window').width;
  const { customCharsRevision, tamerId } = useGame();
  const tamerAccent = TAMERS.find(t => t.id === tamerId)?.accentColor;

  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);

  const root = useMemo(() => {
    if (!characterId) return null;
    const reverseMap = buildReverseMap();
    const rootId = findRoot(characterId, reverseMap);
    return buildTreeNode(rootId, new Set([rootId]));
  }, [characterId, customCharsRevision]);

  const charName = useMemo(() => {
    if (!characterId) return '';
    const c = getCharacter(characterId) ?? CHARACTERS[characterId];
    return c?.name ?? characterId;
  }, [characterId, customCharsRevision]);

  const treeWidth = screenW - 32;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Image source={require('@/assets/images/evo-tree-icon.png')} style={{ width: 18, height: 18 }} />
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            Árvore Evolutiva
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        horizontal={false}
      >
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {charName}
        </Text>
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          Toque em um Digimon para ver as condições de evolução
        </Text>

        {root ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ alignItems: 'flex-start' }}
          >
            <TreeNodeView
              node={root}
              currentId={characterId ?? ''}
              availWidth={treeWidth}
              tamerAccent={tamerAccent}
              onSelect={(node) => setSelectedNode({ charId: node.id, conditions: node.conditions })}
            />
          </ScrollView>
        ) : (
          <View style={styles.emptyWrap}>
            <Feather name="alert-circle" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Linha evolutiva não encontrada.
            </Text>
          </View>
        )}
      </ScrollView>

      <EvoConditionsModal selected={selectedNode} onClose={() => setSelectedNode(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingBottom: 12, borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 36, justifyContent: 'center' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  content: { alignItems: 'center', paddingTop: 20, paddingHorizontal: 16, gap: 4 },
  subtitle: { fontSize: 12, textAlign: 'center', letterSpacing: 0.5, textTransform: 'uppercase' },
  hint: { fontSize: 10, textAlign: 'center', marginBottom: 16, fontStyle: 'italic' },
  emptyWrap: { alignItems: 'center', gap: 12, marginTop: 60 },
  emptyText: { fontSize: 13, textAlign: 'center' },
});
