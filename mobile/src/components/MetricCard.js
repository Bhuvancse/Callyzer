import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import {colors, spacing, borderRadius, fonts, shadows} from '../utils/theme';

const MetricCard = ({title, value, subtitle, icon, color, small = false}) => {
  return (
    <View style={[styles.container, small && styles.containerSmall]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, small && styles.titleSmall]}>{title}</Text>
          <View style={[styles.iconContainer, {backgroundColor: `${color}15`}]}>
            <Icon name={icon} size={small ? 16 : 20} color={color} />
          </View>
        </View>
        <Text style={[styles.value, small && styles.valueSmall, {color}]}>
          {value}
        </Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      <View style={[styles.borderAccent, {backgroundColor: color}]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '50%',
    padding: spacing.sm,
  },
  containerSmall: {
    width: '25%',
  },
  content: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
    overflow: 'hidden',
    position: 'relative',
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: fonts.sizes.sm,
    fontWeight: '500',
    color: colors.textMuted,
    flex: 1,
  },
  titleSmall: {
    fontSize: fonts.sizes.xs,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  value: {
    fontSize: fonts.sizes['2xl'],
    fontWeight: '700',
  },
  valueSmall: {
    fontSize: fonts.sizes.lg,
  },
  subtitle: {
    fontSize: fonts.sizes.xs,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  borderAccent: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    bottom: spacing.sm,
    width: 4,
    borderTopLeftRadius: borderRadius.xl,
    borderBottomLeftRadius: borderRadius.xl,
  },
});

export default MetricCard;
