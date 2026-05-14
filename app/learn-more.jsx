import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  ImageBackground,
  TouchableOpacity,
  Dimensions,
  Platform
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const { width } = Dimensions.get('window')
const BackgroundImage = require('../assets/ScholarConnect background.jpg')

// Professional Blue, Yellow, White Theme
const colors = {
  primary: '#0066CC',
  primaryLight: '#3399FF',
  primaryDark: '#004C99',
  accent: '#FFB800',
  accentLight: '#FFD54F',
  background: '#FFFFFF',
  backgroundLight: '#F0F7FF',
  text: '#1A365D',
  textSecondary: '#4A6FA5',
  textMuted: '#64748B',
  border: '#D4E5F7',
}

export default function LearnMore() {
  const router = useRouter()

  return (
    <ImageBackground 
      source={BackgroundImage} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Back Button */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.primary} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>

        {/* Main Content Card */}
        <View style={styles.contentCard}>
          {/* Title Section */}
          <View style={styles.titleSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="school" size={48} color={colors.primary} />
            </View>
            <Text style={styles.mainTitle}>Working Student Program</Text>
            <Text style={styles.subtitle}>Adventist University of the Philippines</Text>
            <View style={styles.divider} />
          </View>

          {/* Essay Content */}
          <View style={styles.essayContainer}>
            <Text style={styles.essayText}>
              The Adventist University of the Philippines (AUP) offers a Working Student or Work Scholarship Program designed to help students pursue higher education while developing responsibility and practical skills. Through this program, students are given the opportunity to work part-time within the university in exchange for financial assistance that helps cover tuition, accommodation, and daily necessities. The program reflects AUP's commitment to holistic education by combining academic learning with meaningful work experience.
            </Text>
            
            <Text style={styles.essayText}>
              The Working Student Program also teaches valuable life skills such as time management, discipline, and perseverance. Balancing academic responsibilities with work assignments encourages students to become more independent and accountable. In addition, working within the campus allows students to build professional relationships with staff and faculty while contributing to the university community. Overall, AUP's Working Student Program not only eases the financial burden of education but also prepares students for future professional and personal challenges.
            </Text>
          </View>

          {/* Program Benefits Section */}
          <View style={styles.benefitsSection}>
            <Text style={styles.benefitsTitle}>Program Benefits</Text>
            <View style={styles.benefitsList}>
              <View style={styles.benefitItem}>
                <View style={styles.benefitIcon}>
                  <Ionicons name="wallet-outline" size={24} color={colors.accent} />
                </View>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitLabel}>Financial Assistance</Text>
                  <Text style={styles.benefitDescription}>
                    Help cover tuition, accommodation, and daily necessities
                  </Text>
                </View>
              </View>
              
              <View style={styles.benefitItem}>
                <View style={styles.benefitIcon}>
                  <Ionicons name="briefcase-outline" size={24} color={colors.accent} />
                </View>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitLabel}>Work Experience</Text>
                  <Text style={styles.benefitDescription}>
                    Gain practical skills and professional experience
                  </Text>
                </View>
              </View>
              
              <View style={styles.benefitItem}>
                <View style={styles.benefitIcon}>
                  <Ionicons name="time-outline" size={24} color={colors.accent} />
                </View>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitLabel}>Time Management</Text>
                  <Text style={styles.benefitDescription}>
                    Develop discipline and organizational skills
                  </Text>
                </View>
              </View>
              
              <View style={styles.benefitItem}>
                <View style={styles.benefitIcon}>
                  <Ionicons name="people-outline" size={24} color={colors.accent} />
                </View>
                <View style={styles.benefitContent}>
                  <Text style={styles.benefitLabel}>Professional Network</Text>
                  <Text style={styles.benefitDescription}>
                    Build relationships with staff and faculty
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Call to Action */}
          <View style={styles.ctaSection}>
            <Text style={styles.ctaText}>Ready to get started?</Text>
            <TouchableOpacity 
              style={styles.ctaButton}
              onPress={() => router.push('/(auth)/register')}
            >
              <Text style={styles.ctaButtonText}>Register Now</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>ScholarConnect</Text>
          <Text style={styles.footerSubtext}>AUP Working Student Management System</Text>
        </View>
      </ScrollView>
    </ImageBackground>
  )
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    alignSelf: 'flex-start',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  contentCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    marginHorizontal: 20,
    borderRadius: 24,
    padding: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  iconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: colors.border,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  divider: {
    width: 80,
    height: 4,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  essayContainer: {
    marginBottom: 30,
  },
  essayText: {
    fontSize: 16,
    color: colors.text,
    lineHeight: 28,
    textAlign: 'justify',
    marginBottom: 20,
  },
  benefitsSection: {
    backgroundColor: colors.backgroundLight,
    padding: 24,
    borderRadius: 16,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: colors.border,
  },
  benefitsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  benefitsList: {
    gap: 16,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  benefitContent: {
    flex: 1,
  },
  benefitLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  ctaSection: {
    alignItems: 'center',
    paddingTop: 10,
  },
  ctaText: {
    fontSize: 18,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 30,
    gap: 10,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  ctaButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 30,
    marginTop: 20,
  },
  footerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
})

