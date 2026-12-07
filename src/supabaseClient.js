import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://sdkeyjtiaimrsdsvjzjn.supabase.co'
const supabaseKey = 'sb_publishable_C3ga10hCURCzhf_yulUezA_6taWhzn5'

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)