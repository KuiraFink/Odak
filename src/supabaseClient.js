import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://adayrheartrfykzuxheu.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkYXlyaGVhcnRyZnlrenV4aGV1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwMTE1MTksImV4cCI6MjA5MjU4NzUxOX0.pP5ne8IRFT8mnpLKbHqZEw8DYRBC63V-jmJds7_B6W0'

export const supabase = createClient(supabaseUrl, supabaseKey)