import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  View,
} from 'react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import { DefaultText } from './default-text';
import { DefaultTextInput } from './default-text-input';
import { DefaultLongTextInput } from './default-long-text-input';
import { ButtonWithCenteredText } from './button/centered-text';
import { api, japi, uriToBase64 } from '../api/api';
import { TopNavBar } from './top-nav-bar';
import { TopNavBarButton } from './top-nav-bar-button';
import { useAppTheme } from '../app-theme/app-theme';
import { AudioPlayer } from './audio-player';

type IntroGateQuestion = {
  id?: number;
  prompt: string;
  answer_type: 'yes_no' | 'free_text';
  response_mode?: 'text' | 'voice' | 'both';
  is_required: boolean;
  ordinal: number;
  is_active: boolean;
};

type IntroRequestAnswer = {
  id?: number;
  question_id?: number | null;
  prompt_snapshot: string;
  answer_type: 'yes_no' | 'free_text';
  response_mode?: 'text' | 'voice' | 'both';
  answer_text?: string;
  answer_bool?: boolean | null;
  answer_audio_uuid?: string | null;
  answer_audio_data_url?: string | null;
  ordinal: number;
};

type IntroRequestPayload = {
  id: number;
  status: 'pending' | 'accepted' | 'rejected';
  note: string;
  reason_for_reaching_out?: string;
  why_we_may_match?: string;
  voice_note_audio_uuid?: string | null;
  voice_note_audio_data_url?: string | null;
  role: 'requester' | 'recipient' | 'viewer';
  from_person_name: string;
  to_person_name: string;
  answers: IntroRequestAnswer[];
  can_start_intro?: boolean;
};

type IntroRequestState = {
  prospect_uuid: string;
  prospect_name: string;
  who_can_contact_me?: string;
  request_format_preference?: string;
  message_pace_preference?: string;
  questions: IntroGateQuestion[];
  request: IntroRequestPayload | null;
};

const YesNoAnswer = ({
  value,
  onChange,
}: {
  value: boolean | null | undefined;
  onChange: (value: boolean) => void;
}) => {
  return (
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
      {[
        { label: 'Yes', value: true },
        { label: 'No', value: false },
      ].map((option) => (
        <Pressable
          key={option.label}
          onPress={() => onChange(option.value)}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: value === option.value ? '#7a18ff' : '#d8d1df',
            backgroundColor: value === option.value ? '#f5ecff' : 'white',
          }}
        >
          <DefaultText
            style={{
              color: value === option.value ? '#6d28d9' : '#4b4150',
              fontWeight: '700',
            }}
          >
            {option.label}
          </DefaultText>
        </Pressable>
      ))}
    </View>
  );
};

const VoiceAnswerRecorder = ({
  onChange,
}: {
  onChange: (payload: { uri: string | null; base64: string | null }) => void;
}) => {
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'ready'>('idle');
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const recordingRef = useRef<Audio.Recording | undefined>(undefined);

  const startRecording = useCallback(async () => {
    if (recordingState === 'recording') {
      return;
    }

    if ((await Audio.getPermissionsAsync())?.status !== 'granted') {
      await Audio.requestPermissionsAsync();
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const result = await Audio.Recording.createAsync({
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
      web: {
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY.web,
        mimeType: undefined,
      },
    });

    recordingRef.current = result.recording;
    setRecordingState('recording');
  }, [recordingState]);

  const stopRecording = useCallback(async () => {
    if (!recordingRef.current) {
      return;
    }

    await recordingRef.current.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

    const uri = recordingRef.current.getURI() || null;
    recordingRef.current = undefined;
    setRecordingUri(uri);
    setRecordingState(uri ? 'ready' : 'idle');

    if (uri) {
      const base64 = await uriToBase64(uri);
      onChange({
        uri,
        base64: `data:audio/*;base64,${base64}`,
      });
    } else {
      onChange({ uri: null, base64: null });
    }
  }, [onChange]);

  const clearRecording = useCallback(() => {
    recordingRef.current = undefined;
    setRecordingUri(null);
    setRecordingState('idle');
    onChange({ uri: null, base64: null });
  }, [onChange]);

  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {recordingState !== 'recording' ? (
          <ButtonWithCenteredText onPress={startRecording} secondary={recordingState === 'ready'}>
            {recordingState === 'ready' ? 'Re-record voice' : 'Record voice'}
          </ButtonWithCenteredText>
        ) : (
          <ButtonWithCenteredText onPress={stopRecording}>
            Stop recording
          </ButtonWithCenteredText>
        )}
        {recordingUri ? (
          <ButtonWithCenteredText onPress={clearRecording} secondary>
            Remove voice
          </ButtonWithCenteredText>
        ) : null}
      </View>
      {recordingUri ? (
        <AudioPlayer presentation="conversation" uuid={null} uri={recordingUri} sending={false} />
      ) : null}
    </View>
  );
};

const IntroductionRequestScreen = ({ navigation, route }) => {
  const { appTheme } = useAppTheme();
  const personUuid: string = route?.params?.personUuid;
  const name: string = route?.params?.name;
  const photoUuid: string | null = route?.params?.photoUuid ?? null;
  const photoBlurhash: string | null = route?.params?.photoBlurhash ?? null;

  const [state, setState] = useState<IntroRequestState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [reasonForReachingOut, setReasonForReachingOut] = useState('');
  const [whyWeMayMatch, setWhyWeMayMatch] = useState('');
  const [voiceNote, setVoiceNote] = useState<{ uri: string | null; base64: string | null }>({
    uri: null,
    base64: null,
  });
  const [answers, setAnswers] = useState<Record<string, {
    answer_text?: string;
    answer_bool?: boolean | null;
    answer_audio_base64?: string | null;
    answer_audio_uri?: string | null;
  }>>({});

  const loadState = useCallback(async () => {
    setLoading(true);
    setError('');
    const response = await api('get', `/intro-request/${personUuid}`);
    if (!response.ok) {
      setError(response.text || 'Could not load this introduction request.');
      setLoading(false);
      return;
    }

    const nextState = response.json as IntroRequestState;
    setState(nextState);
    setReasonForReachingOut(nextState.request?.reason_for_reaching_out || nextState.request?.note || '');
    setWhyWeMayMatch(nextState.request?.why_we_may_match || '');
    setVoiceNote({
      uri: nextState.request?.voice_note_audio_data_url || null,
      base64: null,
    });

    const nextAnswers: Record<string, {
      answer_text?: string;
      answer_bool?: boolean | null;
      answer_audio_base64?: string | null;
      answer_audio_uri?: string | null;
    }> = {};
    (nextState.request?.answers || []).forEach((answer) => {
      const key = String(answer.question_id ?? answer.ordinal);
      nextAnswers[key] = {
        answer_text: answer.answer_text || '',
        answer_bool: answer.answer_bool,
        answer_audio_uri: answer.answer_audio_data_url || null,
        answer_audio_base64: null,
      };
    });
    setAnswers(nextAnswers);
    setLoading(false);
  }, [personUuid]);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const activeQuestions = useMemo(
    () => (state?.questions || []).filter((question) => question.is_active),
    [state],
  );

  const submitRequest = useCallback(async () => {
    if (!state) {
      return;
    }

    const payloadAnswers = activeQuestions.map((question, index) => {
      const answer = answers[String(question.id ?? index)] || {};
      return {
        question_id: question.id,
        prompt_snapshot: question.prompt,
        answer_type: question.answer_type,
        response_mode: question.response_mode || 'text',
        answer_text: answer.answer_text || '',
        answer_bool: answer.answer_bool ?? null,
        base64_audio_file: answer.answer_audio_base64
          ? { base64: answer.answer_audio_base64 }
          : undefined,
      };
    });

    setSaving(true);
    const response = await japi('post', `/intro-request/${personUuid}`, {
      note: '',
      reason_for_reaching_out: reasonForReachingOut,
      why_we_may_match: whyWeMayMatch,
      base64_audio_file: voiceNote.base64 ? { base64: voiceNote.base64 } : undefined,
      answers: payloadAnswers,
    });
    setSaving(false);

    if (!response.ok) {
      setError(response.text || 'Could not send your request.');
      return;
    }

    await loadState();
  }, [activeQuestions, answers, loadState, personUuid, reasonForReachingOut, state, voiceNote.base64, whyWeMayMatch]);

  const reviewRequest = useCallback(async (path: 'accept' | 'reject') => {
    setSaving(true);
    const response = await japi('post', `/intro-request/${personUuid}/${path}`, {});
    setSaving(false);

    if (!response.ok) {
      setError(response.text || 'Could not update this request.');
      return;
    }

    await loadState();
  }, [loadState, personUuid]);

  const continueToIntro = useCallback(() => {
    navigation.replace(
      'Conversation Screen',
      { personUuid, name, photoUuid, photoBlurhash }
    );
  }, [navigation, personUuid, name, photoUuid, photoBlurhash]);

  const request = state?.request;
  const isRequester = request?.role === 'requester';
  const isRecipient = request?.role === 'recipient';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: appTheme.primaryColor }}>
      <TopNavBar>
        <TopNavBarButton
          onPress={() => navigation.goBack()}
          iconName="arrow-back"
          position="left"
          secondary={true}
        />
        <DefaultText style={{ fontSize: 20, fontWeight: '700' }}>
          Interest request
        </DefaultText>
        <View style={{ width: 40 }} />
      </TopNavBar>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          gap: 14,
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View
          style={{
            padding: 18,
            borderRadius: 22,
            backgroundColor: '#f8f3ff',
            borderWidth: 1,
            borderColor: '#eadcff',
            gap: 8,
          }}
        >
          <DefaultText style={{ color: '#7a5f9a', fontWeight: '700', textTransform: 'uppercase', fontSize: 12 }}>
            {activeQuestions.length === 1 ? 'Private question' : 'Private questions'}
          </DefaultText>
          <DefaultText style={{ fontSize: 28, fontWeight: '900', color: '#24113a' }}>
            {name || state?.prospect_name || 'Connection'}
          </DefaultText>
          <DefaultText style={{ color: '#5c4a73', lineHeight: 22 }}>
            {activeQuestions.length > 0
              ? 'Answer the private questions first. Once the request is accepted, chat can begin.'
              : 'Send an interest request to start a private chat.'}
          </DefaultText>
        </View>

        {!loading && (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Contact style</DefaultText>
            {!!state?.who_can_contact_me && (
              <DefaultText style={styles.requestBody}>
                Who can contact them: {state.who_can_contact_me}
              </DefaultText>
            )}
            {!!state?.request_format_preference && (
              <DefaultText style={styles.requestBody}>
                Request format: {state.request_format_preference}
              </DefaultText>
            )}
            {!!state?.message_pace_preference && (
              <DefaultText style={styles.requestBody}>
                Message pace: {state.message_pace_preference}
              </DefaultText>
            )}
          </View>
        )}

        {loading ? (
          <ActivityIndicator size="large" color={appTheme.brandColor} />
        ) : null}

        {!loading && request?.status === 'accepted' && isRequester ? (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Chat open</DefaultText>
            <DefaultText style={styles.requestBody}>
              {name || state?.prospect_name} accepted your request. You can begin chatting now.
            </DefaultText>
            <ButtonWithCenteredText onPress={continueToIntro}>
              Open chat
            </ButtonWithCenteredText>
          </View>
        ) : null}

        {!loading && request?.status === 'accepted' && isRecipient ? (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Chat open</DefaultText>
            <DefaultText style={styles.requestBody}>
              You accepted this request. The requester can now begin chatting.
            </DefaultText>
          </View>
        ) : null}

        {!loading && request?.status === 'pending' && isRequester ? (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Waiting for response</DefaultText>
            <DefaultText style={styles.requestBody}>
              {name || state?.prospect_name} is reviewing your answers before chat opens.
            </DefaultText>
          </View>
        ) : null}

        {!loading && request?.status === 'rejected' ? (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Request closed</DefaultText>
            <DefaultText style={styles.requestBody}>
              This request was respectfully closed. You can update your answers and try again later.
            </DefaultText>
          </View>
        ) : null}

        {!loading && isRecipient && request?.status === 'pending' ? (
          <View style={styles.requestCard}>
            <DefaultText style={styles.requestTitle}>Review request</DefaultText>
            <DefaultText style={styles.requestBody}>
              {request.from_person_name} answered your private questions. Review them before chat opens.
            </DefaultText>
            {!!(request.reason_for_reaching_out || request.note) && (
              <View style={styles.answerBlock}>
                <DefaultText style={styles.answerPrompt}>Reason for reaching out</DefaultText>
                <DefaultText style={styles.answerText}>
                  {request.reason_for_reaching_out || request.note}
                </DefaultText>
              </View>
            )}
            {!!request.why_we_may_match && (
              <View style={styles.answerBlock}>
                <DefaultText style={styles.answerPrompt}>Why we may match</DefaultText>
                <DefaultText style={styles.answerText}>{request.why_we_may_match}</DefaultText>
              </View>
            )}
            {request.voice_note_audio_data_url ? (
              <View style={styles.answerBlock}>
                <DefaultText style={styles.answerPrompt}>Voice note</DefaultText>
                <AudioPlayer presentation="conversation" uuid={null} uri={request.voice_note_audio_data_url} sending={false} />
              </View>
            ) : null}
            {(request.answers || []).map((answer, index) => (
              <View key={`${answer.question_id ?? index}-${index}`} style={styles.answerBlock}>
                <DefaultText style={styles.answerPrompt}>{answer.prompt_snapshot}</DefaultText>
                {answer.answer_type === 'yes_no' ? (
                  <DefaultText style={styles.answerText}>
                    {answer.answer_bool ? 'Yes' : 'No'}
                  </DefaultText>
                ) : (
                  <>
                    {!!answer.answer_text && (
                      <DefaultText style={styles.answerText}>{answer.answer_text}</DefaultText>
                    )}
                    {answer.answer_audio_data_url ? (
                      <AudioPlayer presentation="conversation" uuid={null} uri={answer.answer_audio_data_url} sending={false} />
                    ) : null}
                    {!answer.answer_text && !answer.answer_audio_data_url ? (
                      <DefaultText style={styles.answerText}>No answer</DefaultText>
                    ) : null}
                  </>
                )}
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              <ButtonWithCenteredText onPress={() => reviewRequest('accept')} loading={saving}>
                Accept request
              </ButtonWithCenteredText>
              <ButtonWithCenteredText
                onPress={() => reviewRequest('reject')}
                loading={saving}
                secondary={true}
              >
                Close request
              </ButtonWithCenteredText>
            </View>
          </View>
        ) : null}

        {!loading && (!request || request.status === 'rejected') ? (
          <View style={styles.requestCard}>
            {activeQuestions.map((question, index) => {
              const key = String(question.id ?? index);
              const value = answers[key] || {};

              return (
                <View key={key} style={styles.answerBlock}>
                  <DefaultText style={styles.answerPrompt}>
                    {question.prompt}
                    {question.is_required ? ' *' : ''}
                  </DefaultText>
                  {question.answer_type === 'yes_no' ? (
                    <YesNoAnswer
                      value={value.answer_bool}
                      onChange={(answerBool) => setAnswers((prev) => ({
                        ...prev,
                        [key]: {
                          ...prev[key],
                          answer_bool: answerBool,
                        },
                      }))}
                    />
                  ) : (
                    <>
                      {question.response_mode !== 'voice' ? (
                        <DefaultLongTextInput
                          placeholder={question.response_mode === 'both' ? 'Write your text answer' : 'Write your answer'}
                          value={value.answer_text || ''}
                          onChangeText={(answerText) => setAnswers((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              answer_text: answerText,
                            },
                          }))}
                          style={{ minHeight: 100, marginLeft: 0, marginRight: 0 }}
                        />
                      ) : null}
                      {question.response_mode !== 'text' ? (
                        <VoiceAnswerRecorder
                          onChange={({ uri, base64 }) => setAnswers((prev) => ({
                            ...prev,
                            [key]: {
                              ...prev[key],
                              answer_audio_uri: uri,
                              answer_audio_base64: base64,
                            },
                          }))}
                        />
                      ) : null}
                    </>
                  )}
                </View>
              );
            })}
            <View style={styles.answerBlock}>
              <DefaultText style={styles.answerPrompt}>Reason for reaching out</DefaultText>
              <DefaultLongTextInput
                placeholder="Why are you reaching out?"
                value={reasonForReachingOut}
                onChangeText={setReasonForReachingOut}
                style={{ minHeight: 110, marginLeft: 0, marginRight: 0 }}
              />
            </View>
            <View style={styles.answerBlock}>
              <DefaultText style={styles.answerPrompt}>Why we may match</DefaultText>
              <DefaultLongTextInput
                placeholder="Share the short reason you think this could be a good match"
                value={whyWeMayMatch}
                onChangeText={setWhyWeMayMatch}
                style={{ minHeight: 90, marginLeft: 0, marginRight: 0 }}
              />
            </View>
            <View style={styles.answerBlock}>
              <DefaultText style={styles.answerPrompt}>Optional voice note</DefaultText>
              <VoiceAnswerRecorder
                onChange={({ uri, base64 }) => setVoiceNote({ uri, base64 })}
              />
              {voiceNote.uri && !voiceNote.base64 ? (
                <AudioPlayer presentation="conversation" uuid={null} uri={voiceNote.uri} sending={false} />
              ) : null}
            </View>
            {error ? (
              <DefaultText style={{ color: '#b3261e', textAlign: 'center' }}>
                {error}
              </DefaultText>
            ) : null}
            <ButtonWithCenteredText onPress={submitRequest} loading={saving}>
              Send request
            </ButtonWithCenteredText>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = {
  requestCard: {
    backgroundColor: 'white',
    borderRadius: 22,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: '#ece4ef',
  },
  requestTitle: {
    fontSize: 22,
    fontWeight: '900' as const,
    color: '#24113a',
  },
  requestBody: {
    color: '#5c4a73',
    lineHeight: 22,
  },
  answerBlock: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#faf7fc',
    borderWidth: 1,
    borderColor: '#eee6f2',
    gap: 8,
  },
  answerPrompt: {
    fontWeight: '700' as const,
    color: '#352747',
  },
  answerText: {
    color: '#5d4d71',
    lineHeight: 21,
  },
};

export {
  IntroductionRequestScreen,
};
