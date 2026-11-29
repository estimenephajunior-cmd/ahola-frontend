import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { DefaultText } from './default-text';
import { ButtonWithCenteredText } from './button/centered-text';
import { japi } from '../api/api';
import { useAppTheme } from '../app-theme/app-theme';
import { isImagePickerOpen } from '../app-state';

type PickedImage = {
  base64: string;
  uri: string;
};

type FieldErrors = Partial<Record<
  | 'reporter_name'
  | 'reporter_email'
  | 'relationship_to_user'
  | 'target_name'
  | 'target_email'
  | 'target_profile_url'
  | 'claim'
  | 'evidence_details'
  | 'base64_file',
  string
>>;

const parseValidationErrors = (text: string): {
  fieldErrors: FieldErrors;
  generalError: string;
} => {
  try {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) {
      return { fieldErrors: {}, generalError: text || 'Could not submit the report right now.' };
    }

    const fieldErrors: FieldErrors = {};

    for (const item of parsed) {
      const loc = Array.isArray(item?.loc) ? item.loc : [];
      const fieldName = String(loc[loc.length - 1] || '').trim() as keyof FieldErrors;
      const message = String(item?.msg || '').trim();

      if (fieldName && message && !fieldErrors[fieldName]) {
        fieldErrors[fieldName] = message;
      }
    }

    return {
      fieldErrors,
      generalError: Object.keys(fieldErrors).length ? '' : 'Please correct the highlighted fields.',
    };
  } catch {
    return {
      fieldErrors: {},
      generalError: text || 'Could not submit the report right now.',
    };
  }
};

const ExternalReportScreen = () => {
  const { appTheme } = useAppTheme();
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [relationshipToUser, setRelationshipToUser] = useState('');
  const [targetName, setTargetName] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetProfileUrl, setTargetProfileUrl] = useState('');
  const [claim, setClaim] = useState('');
  const [evidenceDetails, setEvidenceDetails] = useState('');
  const [pickedImage, setPickedImage] = useState<PickedImage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const clearFieldError = useCallback((field: keyof FieldErrors) => {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  const pickImage = useCallback(async () => {
    if (isImagePickerOpen.value) {
      return;
    }

    isImagePickerOpen.value = true;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9,
        base64: true,
      });

      if (!result.canceled && result.assets[0]?.base64) {
        clearFieldError('base64_file');
        setPickedImage({
          base64: result.assets[0].base64,
          uri: result.assets[0].uri,
        });
      }
    } finally {
      isImagePickerOpen.value = false;
    }
  }, [clearFieldError]);

  const submitReport = useCallback(async () => {
    setIsSubmitting(true);
    setStatusMessage('');
    setFieldErrors({});

    const response = await japi('post', '/external-report', {
      reporter_name: reporterName,
      reporter_email: reporterEmail,
      relationship_to_user: relationshipToUser,
      target_name: targetName,
      target_email: targetEmail,
      target_profile_url: targetProfileUrl,
      claim,
      evidence_details: evidenceDetails,
      base64_file: pickedImage ? {
        position: 0,
        base64: pickedImage.base64,
        top: 0,
        left: 0,
      } : undefined,
    });

    if (response.ok) {
      setStatusMessage('Report submitted. A moderator will review it carefully.');
      setFieldErrors({});
      setReporterName('');
      setReporterEmail('');
      setRelationshipToUser('');
      setTargetName('');
      setTargetEmail('');
      setTargetProfileUrl('');
      setClaim('');
      setEvidenceDetails('');
      setPickedImage(null);
    } else {
      const parsed = parseValidationErrors(response.text || '');
      setFieldErrors(parsed.fieldErrors);
      setStatusMessage(parsed.generalError);
    }

    setIsSubmitting(false);
  }, [
    claim,
    evidenceDetails,
    pickedImage,
    relationshipToUser,
    reporterEmail,
    reporterName,
    targetEmail,
    targetName,
    targetProfileUrl,
  ]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: appTheme.primaryColor }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.container}>
          <DefaultText style={styles.eyebrow}>External report</DefaultText>
          <DefaultText style={styles.title}>Submit evidence for moderator review</DefaultText>
          <DefaultText style={styles.body}>
            Use this form if you are not a signed-in user but need to report a person with specific evidence.
            Reports are reviewed manually. Nothing is actioned automatically.
          </DefaultText>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.reporter_name ? styles.inputError : null]}
              placeholder="Your name"
              value={reporterName}
              onChangeText={(text) => {
                clearFieldError('reporter_name');
                setReporterName(text);
              }}
            />
            {fieldErrors.reporter_name ? <DefaultText style={styles.fieldError}>{fieldErrors.reporter_name}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.reporter_email ? styles.inputError : null]}
              placeholder="Your email"
              value={reporterEmail}
              onChangeText={(text) => {
                clearFieldError('reporter_email');
                setReporterEmail(text);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {fieldErrors.reporter_email ? <DefaultText style={styles.fieldError}>{fieldErrors.reporter_email}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.relationship_to_user ? styles.inputError : null]}
              placeholder="How do you know this person?"
              value={relationshipToUser}
              onChangeText={(text) => {
                clearFieldError('relationship_to_user');
                setRelationshipToUser(text);
              }}
            />
            {fieldErrors.relationship_to_user ? <DefaultText style={styles.fieldError}>{fieldErrors.relationship_to_user}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.target_name ? styles.inputError : null]}
              placeholder="Reported user's name"
              value={targetName}
              onChangeText={(text) => {
                clearFieldError('target_name');
                setTargetName(text);
              }}
            />
            {fieldErrors.target_name ? <DefaultText style={styles.fieldError}>{fieldErrors.target_name}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.target_email ? styles.inputError : null]}
              placeholder="Reported user's email if known"
              value={targetEmail}
              onChangeText={(text) => {
                clearFieldError('target_email');
                setTargetEmail(text);
              }}
              autoCapitalize="none"
            />
            {fieldErrors.target_email ? <DefaultText style={styles.fieldError}>{fieldErrors.target_email}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, fieldErrors.target_profile_url ? styles.inputError : null]}
              placeholder="Reported user's profile link if known"
              value={targetProfileUrl}
              onChangeText={(text) => {
                clearFieldError('target_profile_url');
                setTargetProfileUrl(text);
              }}
              autoCapitalize="none"
            />
            {fieldErrors.target_profile_url ? <DefaultText style={styles.fieldError}>{fieldErrors.target_profile_url}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, styles.textarea, fieldErrors.claim ? styles.inputError : null]}
              placeholder="What happened?"
              value={claim}
              onChangeText={(text) => {
                clearFieldError('claim');
                setClaim(text);
              }}
              multiline
            />
            {fieldErrors.claim ? <DefaultText style={styles.fieldError}>{fieldErrors.claim}</DefaultText> : null}
          </View>

          <View style={styles.fieldBlock}>
            <TextInput
              style={[styles.input, styles.textarea, fieldErrors.evidence_details ? styles.inputError : null]}
              placeholder="What evidence do you have?"
              value={evidenceDetails}
              onChangeText={(text) => {
                clearFieldError('evidence_details');
                setEvidenceDetails(text);
              }}
              multiline
            />
            {fieldErrors.evidence_details ? <DefaultText style={styles.fieldError}>{fieldErrors.evidence_details}</DefaultText> : null}
          </View>

          <ButtonWithCenteredText onPress={pickImage} backgroundColor="#efe5ff" textColor="#5d3c7b">
            {pickedImage ? 'Change evidence image' : 'Add evidence image'}
          </ButtonWithCenteredText>
          {fieldErrors.base64_file ? <DefaultText style={styles.fieldError}>{fieldErrors.base64_file}</DefaultText> : null}

          {pickedImage ? (
            <Image source={{ uri: pickedImage.uri }} style={styles.previewImage} resizeMode="cover" />
          ) : null}

          <ButtonWithCenteredText onPress={submitReport} backgroundColor={appTheme.brandColor} textColor="#fff">
            Submit report
          </ButtonWithCenteredText>

          {isSubmitting ? <ActivityIndicator color={appTheme.brandColor} /> : null}
          {statusMessage ? <DefaultText style={styles.status}>{statusMessage}</DefaultText> : null}

          {Platform.OS === 'web' ? (
            <DefaultText style={styles.note}>Open this page directly at `/#/report` whenever you need it.</DefaultText>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 20,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 760,
    gap: 12,
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: '#8f8a97',
    fontWeight: '700',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
  },
  body: {
    color: '#6b6474',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd3e7',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#d9485f',
  },
  fieldBlock: {
    gap: 6,
  },
  fieldError: {
    color: '#d9485f',
    fontSize: 13,
    lineHeight: 18,
    paddingLeft: 4,
  },
  textarea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  previewImage: {
    width: 200,
    height: 200,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  status: {
    color: '#6b6474',
  },
  note: {
    color: '#8f8a97',
  },
});

export {
  ExternalReportScreen,
};
